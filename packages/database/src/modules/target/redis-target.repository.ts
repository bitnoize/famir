import { DIContainer } from '@famir/common'
import {
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  TARGET_REPOSITORY,
  TargetAccessLevel,
  TargetEntity,
  TargetHosts,
  TargetLink,
  TargetRepository,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawTarget } from './target.functions.js'
import { rawTargetSchema, targetHostsSchema, targetLinkSchema } from './target.schemas.js'

/**
 * Redis-based target repository implementation.
 *
 * @category Target
 */
export class RedisTargetRepository extends RedisBaseRepository implements TargetRepository {
  /**
   * Registers the target repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<TargetRepository>(
      TARGET_REPOSITORY,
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
   * Creates a new target repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'target')

    this.validator
      .addSchema('database-raw-target', rawTargetSchema)
      .addSchema('database-target-link', targetLinkSchema)
      .addSchema('database-target-hosts', targetHostsSchema)
  }

  async create(
    campaignId: string,
    targetId: string,
    accessLevel: TargetAccessLevel,
    donorSecure: boolean,
    donorSub: string,
    donorDomain: string,
    donorPort: number,
    mirrorSecure: boolean,
    mirrorSub: string,
    mirrorPort: number,
    label: string,
    mainPage: string,
    notFoundPage: string,
    faviconIco: string,
    robotsTxt: string,
    sitemapXml: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_target(
        this.options.prefix,
        campaignId,
        targetId,
        accessLevel,
        donorSecure,
        donorSub,
        donorDomain,
        donorPort,
        mirrorSecure,
        mirrorSub,
        mirrorPort,
        label,
        mainPage,
        notFoundPage,
        faviconIco,
        robotsTxt,
        sitemapXml,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          targetId,
          accessLevel,
          donorSecure,
          donorSub,
          donorDomain,
          donorPort,
          mirrorSecure,
          mirrorSub,
          mirrorPort,
          label,
          mainPage,
          notFoundPage,
          faviconIco,
          robotsTxt,
          sitemapXml,
          lockSecret: '********',
        },
      })
    }
  }

  async read(campaignId: string, targetId: string): Promise<TargetEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_target(
        this.options.prefix,
        campaignId,
        targetId
      )

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
          targetId,
        },
      })
    }
  }

  async readHosts(): Promise<TargetHosts> {
    try {
      const hosts = await this.connection.famir.read_target_hosts(this.options.prefix)

      this.validateReply<TargetHosts>('database-target-hosts', hosts)

      return hosts
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'readHosts',
        params: null,
      })
    }
  }

  async find(mirrorHost: string): Promise<TargetLink | null> {
    try {
      const targetLink = await this.connection.famir.find_target_link(
        this.options.prefix,
        mirrorHost
      )

      if (targetLink === null) {
        return null
      }

      this.validateReply<TargetLink>('database-target-link', targetLink)

      return targetLink
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'find',
        params: {
          mirrorHost,
        },
      })
    }
  }

  async update(
    campaignId: string,
    targetId: string,
    mainPage: string,
    notFoundPage: string,
    faviconIco: string,
    robotsTxt: string,
    sitemapXml: string,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.update_target(
        this.options.prefix,
        campaignId,
        targetId,
        mainPage,
        notFoundPage,
        faviconIco,
        robotsTxt,
        sitemapXml,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'update',
        params: {
          campaignId,
          targetId,
          mainPage,
          notFoundPage,
          faviconIco,
          robotsTxt,
          sitemapXml,
          lockSecret: '********',
        },
      })
    }
  }

  async enable(campaignId: string, targetId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.enable_target(
        this.options.prefix,
        campaignId,
        targetId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'enable',
        params: {
          campaignId,
          targetId,
          lockSecret: '********',
        },
      })
    }
  }

  async disable(campaignId: string, targetId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.disable_target(
        this.options.prefix,
        campaignId,
        targetId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'disable',
        params: {
          campaignId,
          targetId,
          lockSecret: '********',
        },
      })
    }
  }

  async delete(campaignId: string, targetId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_target(
        this.options.prefix,
        campaignId,
        targetId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'delete',
        params: {
          campaignId,
          targetId,
          lockSecret: '********',
        },
      })
    }
  }

  async list(campaignId: string): Promise<TargetEntity[] | null> {
    try {
      const index = await this.connection.famir.read_target_index(this.options.prefix, campaignId)

      if (index === null) {
        return null
      }

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((targetId) =>
          this.connection.famir.read_target(this.options.prefix, campaignId, targetId)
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
   * Converts raw Redis data to a target entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The target entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): TargetEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawTarget>('database-raw-target', rawEntity)

    return new TargetEntity(
      rawEntity.campaign_id,
      rawEntity.target_id,
      rawEntity.access_level,
      rawEntity.donor_secure,
      rawEntity.donor_sub,
      rawEntity.donor_domain,
      rawEntity.donor_port,
      rawEntity.mirror_secure,
      rawEntity.mirror_sub,
      rawEntity.mirror_domain,
      rawEntity.mirror_port,
      rawEntity.label,
      rawEntity.main_page,
      rawEntity.not_found_page,
      rawEntity.favicon_ico,
      rawEntity.robots_txt,
      rawEntity.sitemap_xml,
      rawEntity.is_enabled,
      rawEntity.message_count,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of target entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of target entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): TargetEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(TargetEntity.isNotNull)
  }
}
