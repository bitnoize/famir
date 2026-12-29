import { DIContainer } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  PROXY_REPOSITORY,
  ProxyEntity,
  ProxyRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawProxy } from './proxy.functions.js'
import { rawProxySchema } from './proxy.schemas.js'

/**
 * Redis-based proxy repository implementation.
 *
 * @category Proxy
 */
export class RedisProxyRepository extends RedisBaseRepository implements ProxyRepository {
  /**
   * Registers the proxy repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<ProxyRepository>(
      PROXY_REPOSITORY,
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
   * Creates a new proxy repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'proxy')

    this.validator.addSchema('database-raw-proxy', rawProxySchema)
  }

  async create(
    campaignId: string,
    proxyId: string,
    url: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_proxy(
        this.options.prefix,
        campaignId,
        proxyId,
        url,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          proxyId,
          url,
          lockSecret: '********',
        },
      })
    }
  }

  async read(campaignId: string, proxyId: string): Promise<ProxyEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_proxy(
        this.options.prefix,
        campaignId,
        proxyId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          proxyId,
        },
      })
    }
  }

  async enable(campaignId: string, proxyId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.enable_proxy(
        this.options.prefix,
        campaignId,
        proxyId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'enable',
        params: {
          campaignId,
          proxyId,
          lockSecret: '********',
        },
      })
    }
  }

  async disable(campaignId: string, proxyId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.disable_proxy(
        this.options.prefix,
        campaignId,
        proxyId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'disable',
        params: {
          campaignId,
          proxyId,
          lockSecret: '********',
        },
      })
    }
  }

  async delete(campaignId: string, proxyId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_proxy(
        this.options.prefix,
        campaignId,
        proxyId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'delete',
        params: {
          campaignId,
          proxyId,
          lockSecret: '********',
        },
      })
    }
  }

  async list(campaignId: string): Promise<ProxyEntity[] | null> {
    try {
      const index = await this.connection.famir.read_proxy_index(this.options.prefix, campaignId)

      if (index === null) {
        return null
      }

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((proxyId) =>
          this.connection.famir.read_proxy(this.options.prefix, campaignId, proxyId)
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
   * Converts raw Redis data to a proxy entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The proxy entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): ProxyEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawProxy>('database-raw-proxy', rawEntity)

    return new ProxyEntity(
      rawEntity.campaign_id,
      rawEntity.proxy_id,
      rawEntity.url,
      rawEntity.is_enabled,
      rawEntity.message_count,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of proxy entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of proxy entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): ProxyEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(ProxyEntity.isNotNull)
  }
}
