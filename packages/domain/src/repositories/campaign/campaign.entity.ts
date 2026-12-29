/**
 * Represents the campaign entity.
 *
 * @category Campaign Repository
 */
export class CampaignEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends CampaignEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Creates a new campaign entity instance.
   *
   * @param campaignId - The unique identifier for the campaign.
   * @param mirrorDomain - The public-facing mirror domain for the campaign.
   * @param description - The human-readable description for the campaign.
   * @param cryptSecret - The secret used for encrypting session data.
   * @param upgradeSessionPath - The URL path that triggers a session upgrade.
   * @param sessionCookieName - The name of the cookie used to track authorized sessions.
   * @param sessionExpire - The TTL for an authorized session in milliseconds.
   * @param newSessionExpire - The TTL for a not-yet-authorized session in milliseconds.
   * @param messageExpire - The TTL for a message in milliseconds.
   * @param limiterBurst - The limiter burst value.
   * @param limiterRate - The limiter rate value.
   * @param isLocked - The flag indicating if the campaign is blocked.
   * @param flags - The list of flags associated to the campaign.
   * @param proxyIndex - The cardinality of proxy index related to this campaign.
   * @param targetIndex - The cardinality of target index related to this campaign.
   * @param redirectorIndex - The cardinality of redirector index related to this campaign.
   * @param lureIndex - The cardinality of lure index related to this campaign.
   * @param sessionCount - The total number of sessions processed through this campaign.
   * @param sessionHistory - The cardinality of session history related to this campaign.
   * @param messageCount - The total number of messages processed through this campaign.
   * @param messageHistory - The cardinality of message history related to this campaign.
   * @param createdAt - The date and time when the campaign was created.
   */
  constructor(
    readonly campaignId: string,
    readonly mirrorDomain: string,
    readonly description: string,
    readonly cryptSecret: string,
    readonly upgradeSessionPath: string,
    readonly sessionCookieName: string,
    readonly sessionExpire: number,
    readonly newSessionExpire: number,
    readonly messageExpire: number,
    readonly limiterBurst: number,
    readonly limiterRate: number,
    readonly isLocked: boolean,
    readonly flags: string[],
    readonly proxyIndex: number,
    readonly targetIndex: number,
    readonly redirectorIndex: number,
    readonly lureIndex: number,
    readonly sessionCount: number,
    readonly sessionHistory: number,
    readonly messageCount: number,
    readonly messageHistory: number,
    readonly createdAt: Date
  ) {}

  /**
   * Checks if the campaign has a specific flag.
   *
   * @param flag - The flag to check.
   * @returns `true` if the flag exists, `false` otherwise.
   */
  hasFlag(flag: string): boolean {
    return this.flags.includes(flag.toLowerCase())
  }
}
