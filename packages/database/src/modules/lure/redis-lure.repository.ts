import { DIContainer } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  LURE_REPOSITORY,
  LureEntity,
  LureRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawLure } from './lure.functions.js'
import { rawLureSchema } from './lure.schemas.js'

/**
 * Redis-based lure repository implementation.
 *
 * @category Lure
 */
export class RedisLureRepository extends RedisBaseRepository implements LureRepository {
  /**
   * Registers the lure repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<LureRepository>(
      LURE_REPOSITORY,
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
   * Creates a new lure repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'lure')

    this.validator.addSchema('database-raw-lure', rawLureSchema)
  }

  async create(
    campaignId: string,
    lureId: string,
    path: string,
    redirectorId: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_lure(
        this.options.prefix,
        campaignId,
        lureId,
        path,
        redirectorId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          lureId,
          path,
          redirectorId,
          lockSecret: '********',
        },
      })
    }
  }

  async read(campaignId: string, lureId: string): Promise<LureEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_lure(
        this.options.prefix,
        campaignId,
        lureId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          lureId,
        },
      })
    }
  }

  async find(campaignId: string, path: string): Promise<LureEntity | null> {
    try {
      const lureId = await this.connection.famir.find_lure_id(this.options.prefix, campaignId, path)

      if (lureId === null) {
        return null
      }

      this.validateStringReply(lureId)

      const rawEntity = await this.connection.famir.read_lure(
        this.options.prefix,
        campaignId,
        lureId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'find',
        params: {
          campaignId,
          path,
        },
      })
    }
  }

  async enable(campaignId: string, lureId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.enable_lure(
        this.options.prefix,
        campaignId,
        lureId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'enable',
        params: {
          campaignId,
          lureId,
          lockSecret: '********',
        },
      })
    }
  }

  async disable(campaignId: string, lureId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.disable_lure(
        this.options.prefix,
        campaignId,
        lureId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'disable',
        params: {
          campaignId,
          lureId,
          lockSecret: '********',
        },
      })
    }
  }

  async delete(
    campaignId: string,
    lureId: string,
    redirectorId: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_lure(
        this.options.prefix,
        campaignId,
        lureId,
        redirectorId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'delete',
        params: {
          campaignId,
          lureId,
          redirectorId,
          lockSecret: '********',
        },
      })
    }
  }

  async list(campaignId: string): Promise<LureEntity[] | null> {
    try {
      const index = await this.connection.famir.read_lure_index(this.options.prefix, campaignId)

      if (index === null) {
        return null
      }

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((lureId) =>
          this.connection.famir.read_lure(this.options.prefix, campaignId, lureId)
        )
      )

      return this.buildCollection(rawCollection)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'list',
        params: {
          campaignId,
        },
      })
    }
  }

  /**
   * Converts raw Redis data to a lure entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The lure entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): LureEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawLure>('database-raw-lure', rawEntity)

    return new LureEntity(
      rawEntity.campaign_id,
      rawEntity.lure_id,
      rawEntity.path,
      rawEntity.redirector_id,
      rawEntity.is_enabled,
      rawEntity.session_count,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of lure entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of lure entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): LureEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(LureEntity.isNotNull)
  }
}
