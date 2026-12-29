import { DIContainer } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  FullMessageEntity,
  HttpBody,
  HttpConnection,
  HttpError,
  HttpHeaders,
  HttpMethod,
  HttpPayload,
  HttpType,
  Logger,
  LOGGER,
  MESSAGE_REPOSITORY,
  MessageEntity,
  MessageRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import {
  httpConnectionSchema,
  httpErrorsSchema,
  httpHeadersSchema,
  httpPayloadSchema,
} from '@famir/http-tools'
import { RedisBaseRepository } from '../base/index.js'
import { RawFullMessage, RawMessage } from './message.functions.js'
import { rawFullMessageSchema, rawMessageSchema } from './message.schemas.js'

/**
 * Redis-based message repository implementation.
 *
 * @category Message
 */
export class RedisMessageRepository extends RedisBaseRepository implements MessageRepository {
  /**
   * Registers the message repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<MessageRepository>(
      MESSAGE_REPOSITORY,
      (c) =>
        new this(
          c.resolve<Validator>(VALIDATOR),
          c.resolve<Config>(CONFIG),
          c.resolve<Logger>(LOGGER),
          c.resolve<DatabaseConnector>(DATABASE_CONNECTOR)
        )
    )
  }

  /**
   * Creates a new message repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'message')

    this.validator
      .addSchema('database-raw-message', rawMessageSchema)
      .addSchema('database-raw-full-message', rawFullMessageSchema)
      .addSchema('database-message-headers', httpHeadersSchema)
      .addSchema('database-message-connection', httpConnectionSchema)
      .addSchema('database-message-payload', httpPayloadSchema)
      .addSchema('database-message-errors', httpErrorsSchema)
  }

  async create(
    campaignId: string,
    messageId: string,
    proxyId: string,
    targetId: string,
    sessionId: string,
    type: HttpType,
    method: HttpMethod,
    url: string,
    requestHeaders: HttpHeaders,
    requestBody: HttpBody,
    status: number,
    responseHeaders: HttpHeaders,
    responseBody: HttpBody,
    connection: HttpConnection,
    payload: HttpPayload,
    errors: HttpError[],
    analyze: string,
    startTime: number,
    finishTime: number
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_message(
        this.options.prefix,
        campaignId,
        messageId,
        proxyId,
        targetId,
        sessionId,
        type,
        method,
        url,
        this.encodeJson(requestHeaders),
        this.encodeBase64(requestBody),
        status,
        this.encodeJson(responseHeaders),
        this.encodeBase64(responseBody),
        this.encodeJson(connection),
        this.encodeJson(payload),
        this.encodeJson(errors),
        analyze,
        startTime,
        finishTime
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          messageId,
          proxyId,
          targetId,
          sessionId,
          type,
          method,
          url,
          requestHeaders: `JSON object (${Object.keys(requestHeaders).length.toString()} keys)`,
          requestBody: `Base64 data (${requestBody.length.toString()} bytes)`,
          status,
          responseHeaders: `JSON object (${Object.keys(responseHeaders).length.toString()} keys)`,
          responseBody: `Base64 data (${responseBody.length.toString()} bytes)`,
          connection: `JSON object (${Object.keys(connection).length.toString()} keys)`,
          payload: `JSON object (${Object.keys(payload).length.toString()} keys)`,
          errors: `JSON array (${errors.length.toString()} vals)`,
          analyze,
          startTime,
          finishTime,
        },
      })
    }
  }

  async createDummy(
    campaignId: string,
    messageId: string,
    proxyId: string,
    targetId: string,
    sessionId: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_dummy_message(
        this.options.prefix,
        campaignId,
        messageId,
        proxyId,
        targetId,
        sessionId
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'createDummy',
        params: {
          campaignId,
          messageId,
          proxyId,
          targetId,
          sessionId,
        },
      })
    }
  }

  async read(campaignId: string, messageId: string): Promise<MessageEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_message(
        this.options.prefix,
        campaignId,
        messageId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          messageId,
        },
      })
    }
  }

  async readFull(campaignId: string, messageId: string): Promise<FullMessageEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_full_message(
        this.options.prefix,
        campaignId,
        messageId
      )

      return this.buildFullEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'readFull',
        params: {
          campaignId,
          messageId,
        },
      })
    }
  }

  async delete(campaignId: string, messageId: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_message(
        this.options.prefix,
        campaignId,
        messageId
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'delete',
        params: {
          campaignId,
          messageId,
        },
      })
    }
  }

  async list(campaignId: string, offset: number, limit: number): Promise<MessageEntity[] | null> {
    try {
      const index = await this.connection.famir.read_message_history(
        this.options.prefix,
        campaignId,
        offset,
        limit
      )

      if (index === null) {
        return null
      }

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((messageId) =>
          this.connection.famir.read_message(this.options.prefix, campaignId, messageId)
        )
      )

      return this.buildCollection(rawCollection)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'list',
        params: {
          campaignId,
          offset,
          limit,
        },
      })
    }
  }

  /**
   * Converts raw Redis data to a message entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The message entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): MessageEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawMessage>('database-raw-message', rawEntity)

    return new MessageEntity(
      rawEntity.campaign_id,
      rawEntity.message_id,
      rawEntity.proxy_id,
      rawEntity.target_id,
      rawEntity.session_id,
      rawEntity.type,
      rawEntity.method,
      rawEntity.url,
      rawEntity.status,
      rawEntity.analyze,
      rawEntity.start_time,
      rawEntity.finish_time,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts raw Redis data to a full message entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The full message entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildFullEntity(rawEntity: unknown): FullMessageEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawFullMessage>('database-raw-full-message', rawEntity)

    return new FullMessageEntity(
      rawEntity.campaign_id,
      rawEntity.message_id,
      rawEntity.proxy_id,
      rawEntity.target_id,
      rawEntity.session_id,
      rawEntity.type,
      rawEntity.method,
      rawEntity.url,
      this.parseHeaders(rawEntity.request_headers),
      this.decodeBase64(rawEntity.request_body),
      rawEntity.status,
      this.parseHeaders(rawEntity.response_headers),
      this.decodeBase64(rawEntity.response_body),
      this.parseConnection(rawEntity.connection),
      this.parsePayload(rawEntity.payload),
      this.parseErrors(rawEntity.errors),
      rawEntity.analyze,
      rawEntity.start_time,
      rawEntity.finish_time,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of message entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of message entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): MessageEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(MessageEntity.isNotNull)
  }

  /**
   * Decodes a JSON string to an HTTP headers object.
   *
   * @param value - The JSON string to decode.
   * @returns The HTTP headers object.
   * @throws DatabaseError If decoding or validation fails.
   */
  protected parseHeaders(value: string): HttpHeaders {
    const data = this.decodeJson(value)

    this.validateReply<HttpHeaders>('database-message-headers', data)

    return data
  }

  /**
   * Decodes a JSON string to a connection details object.
   *
   * @param value - The JSON string to decode.
   * @returns The connection details object.
   * @throws DatabaseError If decoding or validation fails.
   */
  protected parseConnection(value: string): HttpConnection {
    const data = this.decodeJson(value)

    this.validateReply<HttpConnection>('database-message-connection', data)

    return data
  }

  /**
   * Decodes a JSON string to a payload data object.
   *
   * @param value - The JSON string to decode.
   * @returns The payload data object.
   * @throws DatabaseError If decoding or validation fails.
   */
  protected parsePayload(value: string): HttpPayload {
    const data = this.decodeJson(value)

    this.validateReply<HttpPayload>('database-message-payload', data)

    return data
  }

  /**
   * Decodes a JSON string to a list of error objects.
   *
   * @param value - The JSON string to decode.
   * @returns The array of error objects.
   * @throws DatabaseError If decoding or validation fails.
   */
  protected parseErrors(value: string): HttpError[] {
    const data = this.decodeJson(value)

    this.validateReply<HttpError[]>('database-message-errors', data)

    return data
  }
}
