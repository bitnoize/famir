import { DIContainer } from '@famir/common'
import {
  ANALYZE_QUEUE,
  AnalyzeQueue,
  DatabaseError,
  HttpBody,
  HttpConnection,
  HttpError,
  HttpHeaders,
  HttpMethod,
  HttpPayload,
  HttpServerError,
  HttpType,
  MESSAGE_REPOSITORY,
  MessageRepository,
} from '@famir/domain'

/**
 * DI token for the complete service.
 *
 * @category Complete
 */
export const COMPLETE_SERVICE = Symbol('CompleteService')

/**
 * Represents the complete service.
 *
 * @category Complete
 */
export class CompleteService {
  /**
   * Registers the service as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<CompleteService>(
      COMPLETE_SERVICE,
      (c) =>
        new this(
          c.resolve<MessageRepository>(MESSAGE_REPOSITORY),
          c.resolve<AnalyzeQueue>(ANALYZE_QUEUE)
        )
    )
  }

  /**
   * Creates a new service instance.
   *
   * @param messageRepository - The message repository instance.
   * @param analyzeQueue - The analyze queue instance.
   */
  constructor(
    protected readonly messageRepository: MessageRepository,
    protected readonly analyzeQueue: AnalyzeQueue
  ) {}

  /**
   * Creates a new message.
   */
  async createMessage(data: {
    campaignId: string
    messageId: string
    proxyId: string
    targetId: string
    sessionId: string
    type: HttpType
    method: HttpMethod
    url: string
    requestHeaders: HttpHeaders
    requestBody: HttpBody
    status: number
    responseHeaders: HttpHeaders
    responseBody: HttpBody
    connection: HttpConnection
    payload: HttpPayload
    errors: HttpError[]
    analyze: string
    startTime: number
    finishTime: number
  }): Promise<void> {
    try {
      await this.messageRepository.create(
        data.campaignId,
        data.messageId,
        data.proxyId,
        data.targetId,
        data.sessionId,
        data.type,
        data.method,
        data.url,
        data.requestHeaders,
        data.requestBody,
        data.status,
        data.responseHeaders,
        data.responseBody,
        data.connection,
        data.payload,
        data.errors,
        data.analyze,
        data.startTime,
        data.finishTime
      )

      if (data.analyze) {
        await this.analyzeQueue.addJob(data.analyze, {
          campaignId: data.campaignId,
          messageId: data.messageId,
        })
      }
    } catch (error) {
      if (error instanceof DatabaseError) {
        if (error.isNotFound) {
          throw HttpServerError.serviceUnavailable(`Service unavailable`, {
            reason: `Campaign not found`,
          })
        }

        throw HttpServerError.internalError(`Create message failed`, null, error)
      }

      throw error
    }
  }

  /**
   * Creates a new dummy message (only counters updated, not real message saved).
   */
  async createDummyMessage(data: {
    campaignId: string
    messageId: string
    proxyId: string
    targetId: string
    sessionId: string
  }): Promise<void> {
    try {
      await this.messageRepository.createDummy(
        data.campaignId,
        data.messageId,
        data.proxyId,
        data.targetId,
        data.sessionId
      )
    } catch (error) {
      if (error instanceof DatabaseError) {
        if (error.isNotFound) {
          throw HttpServerError.serviceUnavailable(`Service unavailable`, {
            reason: `Campaign not found`,
          })
        }

        throw HttpServerError.internalError(`Create dummy message failed`, null, error)
      }

      throw error
    }
  }
}
