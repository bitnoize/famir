import { HttpMode, HttpUrlProtocol } from '../../http-proto.js'
import { TARGET_SUB_APEX, TargetAccessLevel } from './target.js'

/**
 * Represents the target entity.
 *
 * @category Target Repository
 */
export class TargetEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends TargetEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Type guard to check if a entity is enabled.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is enabled, `false` otherwise.
   */
  static isEnabled = <T extends TargetEntity>(entity: T): entity is T & { isEnabled: true } => {
    return entity.isEnabled
  }

  /**
   * Creates a new target entity instance.
   *
   * @param campaignId - The ID of the campaign this target belongs to.
   * @param targetId - The unique identifier for the target.
   * @param accessLevel - The type of access level.
   * @param donorSecure - The flag indicating if the donor server uses HTTPS.
   * @param donorSub - The donor subdomain.
   * @param donorDomain - The donor domain name.
   * @param donorPort - The donor server port.
   * @param mirrorSecure - The flag indicating if the mirror server uses HTTPS.
   * @param mirrorSub - The mirror subdomain.
   * @param mirrorDomain - The mirror domain.
   * @param mirrorPort - The mirror server port.
   * @param label - The label for categorization.
   * @param mainPage - The custom main page content.
   * @param notFoundPage - The custom not-found page content.
   * @param faviconIco - The custom favicon.ico content.
   * @param robotsTxt - The custom robots.txt content.
   * @param sitemapXml - The custom sitemap.xml content.
   * @param isEnabled - The flag indicating if the target is currently active for traffic routing.
   * @param messageCount - The total number of messages processed for this target.
   * @param createdAt - The date and time when the target was created.
   */
  constructor(
    readonly campaignId: string,
    readonly targetId: string,
    readonly accessLevel: TargetAccessLevel,
    readonly donorSecure: boolean,
    readonly donorSub: string,
    readonly donorDomain: string,
    readonly donorPort: number,
    readonly mirrorSecure: boolean,
    readonly mirrorSub: string,
    readonly mirrorDomain: string,
    readonly mirrorPort: number,
    readonly label: string,
    readonly mainPage: string,
    readonly notFoundPage: string,
    readonly faviconIco: string,
    readonly robotsTxt: string,
    readonly sitemapXml: string,
    readonly isEnabled: boolean,
    readonly messageCount: number,
    readonly createdAt: Date
  ) {}

  /**
   * The donor protocol.
   *
   * @param mode - The variant of HTTP interaction.
   * @returns The URL protocol given the donorSecure flag.
   */
  donorProtocol(mode: HttpMode): HttpUrlProtocol {
    return this.modeToProtocol[mode][this.donorSecure ? 1 : 0]
  }

  /**
   * The donor hostname.
   *
   * @returns The concatenation of donor sub-domain and domain.
   */
  get donorHostname(): string {
    return this.donorSub !== TARGET_SUB_APEX
      ? [this.donorSub, this.donorDomain].join('.')
      : this.donorDomain
  }

  /**
   * The donor host.
   *
   * @returns The concatenation of donor sub-domain, domain and port.
   */
  get donorHost(): string {
    if (
      (!this.donorSecure && this.donorPort === 80) ||
      (this.donorSecure && this.donorPort === 443)
    ) {
      return this.donorHostname
    } else {
      return [this.donorHostname, this.donorPort.toString()].join(':')
    }
  }

  /**
   * The full donor URL.
   *
   * @param mode - The variant of HTTP interaction.
   * @returns The concatenation of donor protocol and host.
   */
  donorUrl(mode: HttpMode): string {
    return [this.donorProtocol(mode), '//', this.donorHost].join('')
  }

  /**
   * The mirror protocol.
   *
   * @param mode - The variant of HTTP interaction.
   * @returns The URL protocol given the mirrorSecure flag.
   */
  mirrorProtocol(mode: HttpMode): HttpUrlProtocol {
    return this.modeToProtocol[mode][this.donorSecure ? 1 : 0]
  }

  /**
   * The mirror hostname.
   *
   * @returns The concatenation of mirror sub-domain and domain.
   */
  get mirrorHostname(): string {
    return this.mirrorSub !== TARGET_SUB_APEX
      ? [this.mirrorSub, this.mirrorDomain].join('.')
      : this.mirrorDomain
  }

  /**
   * The mirror host.
   *
   * @returns The concatenation of mirror sub-domain, domain and port.
   */
  get mirrorHost(): string {
    if (
      (!this.mirrorSecure && this.mirrorPort === 80) ||
      (this.mirrorSecure && this.mirrorPort === 443)
    ) {
      return this.mirrorHostname
    } else {
      return [this.mirrorHostname, this.mirrorPort.toString()].join(':')
    }
  }

  /**
   * The full mirror URL.
   *
   * @param mode - The variant of HTTP interaction.
   * @returns The concatenation of mirror protocol and host.
   */
  mirrorUrl(mode: HttpMode): string {
    return [this.mirrorProtocol(mode), '//', this.mirrorHost].join('')
  }

  #flags: Set<string> = new Set()

  /**
   * The flags associated to the target.
   *
   * An ephemeral field; in reality, the data is not stored in the database.
   */
  get flags(): string[] {
    return Array.from(this.#flags)
  }

  /**
   * Checks if the target has a specific flag.
   *
   * @param flag - The flag to check.
   * @returns `true` if the flag exists, `false` otherwise.
   */
  hasFlag(flag: string): boolean {
    return this.#flags.has(flag)
  }

  /**
   * Appends a specific flag to the target.
   *
   * @param flag - The flag to append.
   */
  appendFlag(flag: string) {
    this.#flags.add(flag)
  }

  /**
   * Removes a specific flag from the target.
   *
   * @param flag - The flag to remove.
   */
  removeFlag(flag: string) {
    this.#flags.delete(flag)
  }

  private readonly modeToProtocol: Record<HttpMode, readonly [HttpUrlProtocol, HttpUrlProtocol]> = {
    normal: ['http:', 'https:'],
    websocket: ['ws:', 'wss:'],
  }
}

/**
 * Represents the enabled target entity.
 *
 * @category Target Repository
 */
export interface EnabledTargetEntity extends TargetEntity {
  /** Guaranteed to be `true` for enabled targets. */
  isEnabled: true
}
