/**
 * Represents the proxy entity.
 *
 * @category Proxy Repository
 */
export class ProxyEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends ProxyEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Type guard to check if a entity is enabled.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is enabled, `false` otherwise.
   */
  static isEnabled = <T extends ProxyEntity>(entity: T): entity is T & { isEnabled: true } => {
    return entity.isEnabled
  }

  /**
   * Creates a new proxy entity instance.
   *
   * @param campaignId - The ID of the campaign this proxy belongs to.
   * @param proxyId - The unique identifier for the proxy.
   * @param url - The upstream URL for the proxy.
   * @param isEnabled - The flag indicating if the proxy is currently active for traffic routing.
   * @param messageCount - The total number of messages processed through this proxy.
   * @param createdAt - The date and time when the proxy was created.
   */
  constructor(
    readonly campaignId: string,
    readonly proxyId: string,
    readonly url: string,
    readonly isEnabled: boolean,
    readonly messageCount: number,
    readonly createdAt: Date
  ) {}
}

/**
 * Represents the enabled proxy entity.
 *
 * @category Proxy Repository
 */
export interface EnabledProxyEntity extends ProxyEntity {
  /** Guaranteed to be `true` for enabled proxies. */
  isEnabled: true
}
