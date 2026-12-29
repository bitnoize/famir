import { DIContainer, randomIdent } from '@famir/common'
import {
  CAMPAIGN_LOCK_TIMEOUT,
  CAMPAIGN_REPOSITORY,
  CampaignEntity,
  CampaignLimiter,
  CampaignRepository,
  CONFIG,
  Config,
  DATABASE_CONNECTOR,
  DatabaseConnector,
  DatabaseError,
  Logger,
  LOGGER,
  Validator,
  VALIDATOR,
} from '@famir/domain'
import { RedisBaseRepository } from '../base/index.js'
import { RawCampaign, RawCampaignLimiter } from './campaign.functions.js'
import { rawCampaignLimiterSchema, rawCampaignSchema } from './campaign.schemas.js'

/**
 * Redis-based campaign repository implementation.
 *
 * @category Campaign
 */
export class RedisCampaignRepository extends RedisBaseRepository implements CampaignRepository {
  /**
   * Registers the campaign repository as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<CampaignRepository>(
      CAMPAIGN_REPOSITORY,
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
   * Creates a new campaign repository instance.
   *
   * @param validator - The validator instance.
   * @param config - The config instance.
   * @param logger - The logger instance.
   * @param connector - The connector instance.
   */
  constructor(validator: Validator, config: Config, logger: Logger, connector: DatabaseConnector) {
    super(validator, config, logger, connector, 'campaign')

    this.validator
      .addSchema('database-raw-campaign', rawCampaignSchema)
      .addSchema('database-raw-campaign-limiter', rawCampaignLimiterSchema)
  }

  async create(
    campaignId: string,
    mirrorDomain: string,
    description: string,
    cryptSecret: string,
    upgradeSessionPath: string,
    sessionCookieName: string,
    sessionExpire: number,
    newSessionExpire: number,
    messageExpire: number,
    limiterBurst: number,
    limiterRate: number
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.create_campaign(
        this.options.prefix,
        campaignId,
        mirrorDomain,
        description,
        cryptSecret,
        upgradeSessionPath,
        sessionCookieName,
        sessionExpire,
        newSessionExpire,
        messageExpire,
        limiterBurst,
        limiterRate
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'create',
        params: {
          campaignId,
          mirrorDomain,
          description: `Content string (${description.length.toString()} bytes)`,
          cryptSecret: '********',
          upgradeSessionPath,
          sessionCookieName,
          sessionExpire,
          newSessionExpire,
          messageExpire,
          limiterBurst,
          limiterRate,
        },
      })
    }
  }

  async read(campaignId: string): Promise<CampaignEntity | null> {
    try {
      const rawEntity = await this.connection.famir.read_campaign(this.options.prefix, campaignId)

      return this.buildEntity(rawEntity)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'read',
        params: {
          campaignId,
        },
      })
    }
  }

  async lock(campaignId: string): Promise<string> {
    const lockSecret = randomIdent()

    try {
      const statusReply = await this.connection.famir.lock_campaign(
        this.options.prefix,
        campaignId,
        lockSecret,
        CAMPAIGN_LOCK_TIMEOUT
      )

      this.checkStatusReply(statusReply)

      return lockSecret
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'lock',
        params: {
          campaignId,
          lockSecret: '********',
        },
      })
    }
  }

  async unlock(campaignId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.unlock_campaign(
        this.options.prefix,
        campaignId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'unlock',
        params: {
          campaignId,
          lockSecret: '********',
        },
      })
    }
  }

  async update(
    campaignId: string,
    description: string,
    sessionExpire: number,
    newSessionExpire: number,
    messageExpire: number,
    limiterBurst: number,
    limiterRate: number,
    lockSecret: string
  ): Promise<void> {
    try {
      const statusReply = await this.connection.famir.update_campaign(
        this.options.prefix,
        campaignId,
        description,
        sessionExpire,
        newSessionExpire,
        messageExpire,
        limiterBurst,
        limiterRate,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'update',
        params: {
          campaignId,
          description: `Content string (${description.length.toString()} bytes)`,
          sessionExpire,
          newSessionExpire,
          messageExpire,
          limiterBurst,
          limiterRate,
          lockSecret: '********',
        },
      })
    }
  }

  async appendFlag(campaignId: string, flag: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.append_campaign_flag(
        this.options.prefix,
        campaignId,
        flag
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'appendFlag',
        params: {
          campaignId,
          flag,
        },
      })
    }
  }

  async removeFlag(campaignId: string, flag: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.remove_campaign_flag(
        this.options.prefix,
        campaignId,
        flag
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'removeFlag',
        params: {
          campaignId,
          flag,
        },
      })
    }
  }

  async delete(campaignId: string, lockSecret: string): Promise<void> {
    try {
      const statusReply = await this.connection.famir.delete_campaign(
        this.options.prefix,
        campaignId,
        lockSecret
      )

      this.checkStatusReply(statusReply)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'delete',
        params: {
          campaignId,
          lockSecret: '********',
        },
      })
    }
  }

  async list(): Promise<CampaignEntity[]> {
    try {
      const index = await this.connection.famir.read_campaign_index(this.options.prefix)

      this.validateArrayStringsReply(index)

      const rawCollection = await Promise.all(
        index.map((campaignId) =>
          this.connection.famir.read_campaign(this.options.prefix, campaignId)
        )
      )

      return this.buildCollection(rawCollection)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'list',
        params: null,
      })
    }
  }

  async checkLimiter(
    campaignId: string,
    identity: string,
    cost: number
  ): Promise<CampaignLimiter | null> {
    try {
      const rawLimiter = await this.connection.famir.check_campaign_limiter(
        this.options.prefix,
        campaignId,
        identity,
        cost
      )

      return this.buildLimiter(rawLimiter)
    } catch (error) {
      throw DatabaseError.wrap(error, {
        repository: this.repositoryName,
        method: 'checkLimiter',
        params: {
          campaignId,
          identity,
          cost,
        },
      })
    }
  }

  /**
   * Converts raw Redis data to a campaign entity.
   *
   * @param rawEntity - The raw data from Redis.
   * @returns The campaign entity, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildEntity(rawEntity: unknown): CampaignEntity | null {
    if (rawEntity === null) {
      return null
    }

    this.validateReply<RawCampaign>('database-raw-campaign', rawEntity)

    return new CampaignEntity(
      rawEntity.campaign_id,
      rawEntity.mirror_domain,
      rawEntity.description,
      rawEntity.crypt_secret,
      rawEntity.upgrade_session_path,
      rawEntity.session_cookie_name,
      rawEntity.session_expire,
      rawEntity.new_session_expire,
      rawEntity.message_expire,
      rawEntity.limiter_burst,
      rawEntity.limiter_rate,
      rawEntity.is_locked,
      rawEntity.flags,
      rawEntity.proxy_index,
      rawEntity.target_index,
      rawEntity.redirector_index,
      rawEntity.lure_index,
      rawEntity.session_count,
      rawEntity.session_history,
      rawEntity.message_count,
      rawEntity.message_history,
      new Date(rawEntity.created_at)
    )
  }

  /**
   * Converts a list of raw Redis data to a list of campaign entities.
   *
   * @param rawCollection - The array of raw data from Redis.
   * @returns The array of campaign entities.
   * @throws DatabaseError If the array of raw data fails validation.
   */
  protected buildCollection(rawCollection: unknown): CampaignEntity[] {
    this.validateArrayReply(rawCollection)

    return rawCollection
      .map((rawEntity) => this.buildEntity(rawEntity))
      .filter(CampaignEntity.isNotNull)
  }

  /**
   * Converts raw Redis data to a campaign limiter.
   *
   * @param rawLimiter - The raw data from Redis.
   * @returns The campaign limiter, or `null` if the raw data is `null`.
   * @throws DatabaseError If the raw data fails validation.
   */
  protected buildLimiter(rawLimiter: unknown): CampaignLimiter | null {
    if (rawLimiter === null) {
      return null
    }

    this.validateReply<RawCampaignLimiter>('database-raw-campaign-limiter', rawLimiter)

    return {
      isAllowed: rawLimiter.is_allowed,
      tokens: rawLimiter.tokens,
      ts: rawLimiter.ts,
      retryAfter: rawLimiter.retry_after,
    }
  }
}
