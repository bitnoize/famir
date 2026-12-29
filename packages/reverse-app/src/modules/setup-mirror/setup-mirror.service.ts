import { DIContainer } from '@famir/common'
import {
  CAMPAIGN_REPOSITORY,
  CampaignEntity,
  CampaignRepository,
  EnabledTargetEntity,
  HttpServerError,
  TARGET_REPOSITORY,
  TargetEntity,
  TargetLink,
  TargetRepository,
} from '@famir/domain'
import { BaseService } from '../base/index.js'

/**
 * DI token for the setup-mirror service.
 *
 * @category SetupMirror
 */
export const SETUP_MIRROR_SERVICE = Symbol('SetupMirrorService')

/**
 * Represents the setup-mirror service.
 *
 * @category SetupMirror
 */
export class SetupMirrorService extends BaseService {
  /**
   * Registers the service as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<SetupMirrorService>(
      SETUP_MIRROR_SERVICE,
      (c) =>
        new this(
          c.resolve<CampaignRepository>(CAMPAIGN_REPOSITORY),
          c.resolve<TargetRepository>(TARGET_REPOSITORY)
        )
    )
  }

  /**
   * Creates a new service instance.
   *
   * @param campaignRepository - The campaign repository instance.
   * @param targetRepository - The target repository instance.
   */
  constructor(
    protected readonly campaignRepository: CampaignRepository,
    protected readonly targetRepository: TargetRepository
  ) {
    super('setupMirror')
  }

  async findTargetLink(data: { mirrorHost: string }): Promise<TargetLink> {
    const targetLink = await this.targetRepository.find(data.mirrorHost)

    if (!targetLink) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Target link not found`,
      })
    }

    return targetLink
  }

  async checkCampaignLimiter(data: {
    campaignId: string
    identity: string
    cost: number
  }): Promise<void> {
    const limiter = await this.campaignRepository.checkLimiter(
      data.campaignId,
      data.identity,
      data.cost
    )

    if (!limiter) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Campaign not found`,
      })
    }

    if (!limiter.isAllowed) {
      throw HttpServerError.tooManyRequests(`Too many requests`, {
        limiter,
      })
    }
  }

  async readCampaign(data: { campaignId: string }): Promise<CampaignEntity> {
    const campaign = await this.campaignRepository.read(data.campaignId)

    if (!campaign) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Campaign not found`,
      })
    }

    return campaign
  }

  async readTarget(data: { campaignId: string; targetId: string }): Promise<EnabledTargetEntity> {
    const target = await this.targetRepository.read(data.campaignId, data.targetId)

    if (!target) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Target not found`,
      })
    }

    if (!TargetEntity.isEnabled(target)) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Target is disabled`,
      })
    }

    return target
  }

  async listTargets(data: { campaignId: string }): Promise<TargetEntity[]> {
    const targets = await this.targetRepository.list(data.campaignId)

    if (!targets) {
      throw HttpServerError.serviceUnavailable(`Service unavailable`, {
        reason: `Campaign not found`,
      })
    }

    return targets
  }
}
