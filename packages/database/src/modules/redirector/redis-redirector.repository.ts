import { DIContainer } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  REDIRECTOR_REPOSITORY,
  RedirectorEntity,
  RedirectorRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawRedirector } from './redirector.functions.js'
import { rawRedirectorSchema } from './redirector.schemas.js'

/**
 * Redis-based redirector repository implementation.
 *
 * @category Redirector
 */
export class RedisRedirectorRepository extends RedisBaseRepository implements RedirectorRepository {
  /**
   * Registers the redirector repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<RedirectorRepository>(
      REDIRECTOR_REPOSITORY,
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
   * Creates a new redirector repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'redirector')

    this.validator.addSchema('database-raw-redirector', rawRedirectorSchema)
  }

  async create(
    campaignId: string,
    redirectorId: string,
    page: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_redirector(
        this.options.prefix,
        campaignId,
        redirectorId,
        page,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          redirectorId,
          page,
          lockSecret: '********',
        },
      })
    }
  }

  async read(campaignId: string, redirectorId: string): Promise<RedirectorEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_redirector(
        this.options.prefix,
        campaignId,
        redirectorId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          redirectorId,
        },
      })
    }
  }

  async update(
    campaignId: string,
    redirectorId: string,
    page: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.update_redirector(
        this.options.prefix,
        campaignId,
        redirectorId,
        page,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'update',
        params: {
          campaignId,
          redirectorId,
          page,
          lockSecret: '********',
        },
      })
    }
  }

  async appendFields(
    campaignId: string,
    redirectorId: string,
    fields: string[],
    lockSecret: string
  ): Promise<void> {
    try {
      if (fields.length === 0) {
        return
      }

      const statusReplies = await Promise.all(
        fields.map((field) =>
          this.connection.famir.append_redirector_field(
            this.options.prefix,
            campaignId,
            redirectorId,
            field,
            lockSecret
          )
        )
      )

      this.checkStatusReplies(statusReplies)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'appendFields',
        params: {
          campaignId,
          redirectorId,
          fields,
          lockSecret: '********',
        },
      })
    }
  }

  async clearFields(campaignId: string, redirectorId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.clear_redirector_fields(
        this.options.prefix,
        campaignId,
        redirectorId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'clearFields',
        params: {
          campaignId,
          redirectorId,
          lockSecret: '********',
        },
      })
    }
  }

  async delete(campaignId: string, redirectorId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_redirector(
        this.options.prefix,
        campaignId,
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
          redirectorId,
          lockSecret: '********',
        },
      })
    }
  }

  async list(campaignId: string): Promise<RedirectorEntity[] | null> {
    try {
      const index = await this.connection.famir.read_redirector_index(
        this.options.prefix,
        campaignId
      )

      if (index === null) {
        return null
      }

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((redirectorId) =>
          this.connection.famir.read_redirector(this.options.prefix, campaignId, redirectorId)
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
   * Converts raw Redis data to a redirector entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The redirector entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): RedirectorEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawRedirector>('database-raw-redirector', rawEntity)

    return new RedirectorEntity(
      rawEntity.campaign_id,
      rawEntity.redirector_id,
      rawEntity.page,
      rawEntity.fields,
      rawEntity.lure_count,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of redirector entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of redirector entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): RedirectorEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(RedirectorEntity.isNotNull)
  }
}
