import { DIContainer, randomIdent } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  SESSION_REPOSITORY,
  SessionEntity,
  SessionRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawSession } from './session.functions.js'
import { rawSessionSchema } from './session.schemas.js'

/**
 * Redis-based session repository implementation.
 *
 * @category Session
 */
export class RedisSessionRepository extends RedisBaseRepository implements SessionRepository {
  /**
   * Registers the session repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<SessionRepository>(
      SESSION_REPOSITORY,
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
   * Creates a new session repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'session')

    this.validator.addSchema('database-raw-session', rawSessionSchema)
  }

  async create(campaignId: string): Promise<SessionEntity> {
    const [sessionId, secret] = [randomIdent(), randomIdent()]

    try {
      const [statusReply, rawEntity] = await Promise.all([
        this.connection.famir.create_session(this.options.prefix, campaignId, sessionId, secret),

        this.connection.famir.read_session(this.options.prefix, campaignId, sessionId),
      ])

      this.checkStatusReply(statusReply)

      return this.buildEntityStrict(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          sessionId,
          secret: '********',
        },
      })
    }
  }

  async read(campaignId: string, sessionId: string): Promise<SessionEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_session(
        this.options.prefix,
        campaignId,
        sessionId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          sessionId,
        },
      })
    }
  }

  async auth(campaignId: string, sessionId: string): Promise<SessionEntity> {
    try {
      const [statusReply, rawEntity] = await Promise.all([
        this.connection.famir.auth_session(this.options.prefix, campaignId, sessionId),

        this.connection.famir.read_session(this.options.prefix, campaignId, sessionId),
      ])

      this.checkStatusReply(statusReply)

      return this.buildEntityStrict(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'auth',
        params: {
          campaignId,
          sessionId,
        },
      })
    }
  }

  async upgrade(
    campaignId: string,
    lureId: string,
    sessionId: string,
    secret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.upgrade_session(
        this.options.prefix,
        campaignId,
        lureId,
        sessionId,
        secret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'upgrade',
        params: {
          campaignId,
          lureId,
          sessionId,
          secret: '********',
        },
      })
    }
  }

  async revoke(campaignId: string, sessionId: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.revoke_session(
        this.options.prefix,
        campaignId,
        sessionId
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'revoke',
        params: {
          campaignId,
          sessionId,
        },
      })
    }
  }

  async list(campaignId: string, offset: number, limit: number): Promise<SessionEntity[] | null> {
    try {
      const index = await this.connection.famir.read_session_history(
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
        index.map((sessionId) =>
          this.connection.famir.read_session(this.options.prefix, campaignId, sessionId)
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
   * Converts raw Redis data to a session entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The session entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): SessionEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawSession>('database-raw-session', rawEntity)

    return new SessionEntity(
      rawEntity.campaign_id,
      rawEntity.session_id,
      rawEntity.proxy_id,
      rawEntity.secret,
      rawEntity.is_upgraded,
      rawEntity.is_revoked,
      rawEntity.message_count,
      new Date(rawEntity.created_at),
      new Date(rawEntity.authorized_at)
    )
  }

  /**
   * Converts raw Redis data to a session entity and asserts it exists.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The session entity.
   * @throws DatabaseError If the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntityStrict(rawEntity: unknown): SessionEntity {
    const entity = this.buildEntity(rawEntity)

    if (!SessionEntity.isNotNull(entity)) {
      throw DatabaseError.internalError(`Session unexpected lost`)
    }

    return entity
  }

  /**
   * Converts a list of raw Redis data to a list of session entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of session entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): SessionEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(SessionEntity.isNotNull)
  }
}
