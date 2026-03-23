import { Redis } from 'ioredis'
import queueConfig from '#config/queue'

const CANCEL_KEY_PREFIX = 'download:cancel:'
const CANCEL_KEY_TTL_SECONDS = 300

export class RedisService {
  private redis: Redis

  constructor() {
    this.redis = new Redis({
      host: queueConfig.connection.host,
      port: queueConfig.connection.port,
      maxRetriesPerRequest: null,
    })
  }

  async setCancelFlag(jobId: string): Promise<void> {
    await this.redis.set(`${CANCEL_KEY_PREFIX}${jobId}`, '1', 'EX', CANCEL_KEY_TTL_SECONDS)
  }

  async checkCancelFlag(jobId: string): Promise<boolean> {
    const value = await this.redis.get(`${CANCEL_KEY_PREFIX}${jobId}`)
    return value === '1'
  }

  async clearCancelFlag(jobId: string): Promise<void> {
    await this.redis.del(`${CANCEL_KEY_PREFIX}${jobId}`)
  }

  async close(): Promise<void> {
    await this.redis.quit()
  }
}
