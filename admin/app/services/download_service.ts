import { inject } from '@adonisjs/core'
import { QueueService } from './queue_service.js'
import { RedisService } from './redis_service.js'
import { RunDownloadJob } from '#jobs/run_download_job'
import { DownloadModelJob } from '#jobs/download_model_job'
import { DownloadJobWithProgress } from '../../types/downloads.js'
import { normalize } from 'path'

const CANCELLED_REASON = 'Cancelled by user'

@inject()
export class DownloadService {
  constructor(private queueService: QueueService) {}

  private mapJobStatus(failedReason?: string): 'active' | 'failed' | 'cancelled' {
    if (!failedReason) return 'active'
    if (failedReason === CANCELLED_REASON) return 'cancelled'
    return 'failed'
  }

  async listDownloadJobs(filetype?: string): Promise<DownloadJobWithProgress[]> {
    // Get regular file download jobs (zim, map, etc.)
    const queue = this.queueService.getQueue(RunDownloadJob.queue)
    const fileJobs = await queue.getJobs(['waiting', 'active', 'delayed', 'failed'])

    const fileDownloads = fileJobs.map((job) => {
      const status = this.mapJobStatus(job.failedReason)
      return {
        jobId: job.id!.toString(),
        url: job.data.url,
        progress: parseInt(job.progress.toString(), 10),
        filepath: normalize(job.data.filepath),
        filetype: job.data.filetype,
        status,
        failedReason: job.failedReason || undefined,
        canRestart: status === 'failed' || status === 'cancelled',
      }
    })

    // Get Ollama model download jobs
    const modelQueue = this.queueService.getQueue(DownloadModelJob.queue)
    const modelJobs = await modelQueue.getJobs(['waiting', 'active', 'delayed', 'failed'])

    const modelDownloads = modelJobs.map((job) => {
      const status = this.mapJobStatus(job.failedReason)
      return {
        jobId: job.id!.toString(),
        url: job.data.modelName || 'Unknown Model',
        progress: parseInt(job.progress.toString(), 10),
        filepath: job.data.modelName || 'Unknown Model',
        filetype: 'model',
        status,
        failedReason: job.failedReason || undefined,
        canRestart: status === 'failed' || status === 'cancelled',
      }
    })

    const allDownloads = [...fileDownloads, ...modelDownloads]

    // Filter by filetype if specified
    const filtered = allDownloads.filter((job) => !filetype || job.filetype === filetype)

    // Sort: active downloads first (by progress desc), then failed/cancelled at the bottom
    return filtered.sort((a, b) => {
      const aIsActive = a.status === 'active'
      const bIsActive = b.status === 'active'
      if (aIsActive && !bIsActive) return -1
      if (!aIsActive && bIsActive) return 1
      return b.progress - a.progress
    })
  }

  async stopJobs(
    jobIds: string[]
  ): Promise<{ results: Array<{ jobId: string; success: boolean; message: string }> }> {
    const redisService = new RedisService()
    const results: Array<{ jobId: string; success: boolean; message: string }> = []

    try {
      for (const jobId of jobIds) {
        try {
          const { job } = await this.findJob(jobId)
          if (!job) {
            results.push({ jobId, success: false, message: 'Job not found' })
            continue
          }

          const state = await job.getState()

          if (state === 'waiting' || state === 'delayed') {
            await job.remove()
            results.push({ jobId, success: true, message: 'Removed from queue' })
          } else if (state === 'active') {
            await redisService.setCancelFlag(jobId)
            results.push({ jobId, success: true, message: 'Cancel signal sent' })
          } else if (state === 'failed') {
            results.push({ jobId, success: false, message: 'Job already failed' })
          } else {
            results.push({ jobId, success: false, message: `Cannot stop job in state: ${state}` })
          }
        } catch (error: any) {
          results.push({ jobId, success: false, message: error.message })
        }
      }
    } finally {
      await redisService.close()
    }

    return { results }
  }

  async restartJobs(jobIds: string[]): Promise<{
    results: Array<{ jobId: string; success: boolean; newJobId?: string; message: string }>
  }> {
    const results: Array<{ jobId: string; success: boolean; newJobId?: string; message: string }> =
      []

    for (const jobId of jobIds) {
      try {
        const { job, queueName } = await this.findJob(jobId)
        if (!job) {
          results.push({ jobId, success: false, message: 'Job not found' })
          continue
        }

        const state = await job.getState()
        if (state !== 'failed') {
          results.push({ jobId, success: false, message: `Cannot restart job in state: ${state}` })
          continue
        }

        const jobData = job.data
        await job.remove()

        if (queueName === RunDownloadJob.queue) {
          const result = await RunDownloadJob.dispatch(jobData)
          results.push({
            jobId,
            success: true,
            newJobId: result.job?.id?.toString(),
            message: 'Restarted',
          })
        } else if (queueName === DownloadModelJob.queue) {
          const result = await DownloadModelJob.dispatch(jobData)
          results.push({
            jobId,
            success: true,
            newJobId: result.job?.id?.toString(),
            message: 'Restarted',
          })
        }
      } catch (error: any) {
        results.push({ jobId, success: false, message: error.message })
      }
    }

    return { results }
  }

  async removeFailedJob(jobId: string): Promise<void> {
    for (const queueName of [RunDownloadJob.queue, DownloadModelJob.queue]) {
      const queue = this.queueService.getQueue(queueName)
      const job = await queue.getJob(jobId)
      if (job) {
        await job.remove()
        return
      }
    }
  }

  private async findJob(jobId: string): Promise<{
    job: Awaited<ReturnType<typeof import('bullmq').Queue.prototype.getJob>>
    queueName: string
  }> {
    for (const queueName of [RunDownloadJob.queue, DownloadModelJob.queue]) {
      const queue = this.queueService.getQueue(queueName)
      const job = await queue.getJob(jobId)
      if (job) {
        return { job, queueName }
      }
    }
    return { job: undefined, queueName: '' }
  }
}
