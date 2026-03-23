import type { HttpContext } from '@adonisjs/core/http'
import { DownloadService } from '#services/download_service'
import { downloadJobsByFiletypeSchema, jobIdsSchema } from '#validators/download'
import { inject } from '@adonisjs/core'

@inject()
export default class DownloadsController {
  constructor(private downloadService: DownloadService) {}

  async index() {
    return this.downloadService.listDownloadJobs()
  }

  async filetype({ request }: HttpContext) {
    const payload = await request.validateUsing(downloadJobsByFiletypeSchema)
    return this.downloadService.listDownloadJobs(payload.params.filetype)
  }

  async removeJob({ params }: HttpContext) {
    await this.downloadService.removeFailedJob(params.jobId)
    return { success: true }
  }

  async stopJobs({ request }: HttpContext) {
    const { jobIds } = await request.validateUsing(jobIdsSchema)
    return this.downloadService.stopJobs(jobIds)
  }

  async restartJobs({ request }: HttpContext) {
    const { jobIds } = await request.validateUsing(jobIdsSchema)
    return this.downloadService.restartJobs(jobIds)
  }
}
