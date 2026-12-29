/**
 * Represents the session entity.
 *
 * @category Session Repository
 */
export class SessionEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends SessionEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Creates a new session entity instance.
   *
   * @param campaignId - The ID of the campaign this session belongs to.
   * @param sessionId - The unique identifier for the session.
   * @param proxyId - The ID of the proxy assigned to this session.
   * @param secret - The session secret for secure operations.
   * @param isUpgraded - The flag indicating if the session has been upgraded.
   * @param isRevoked - The flag indicating if the session has been revoked.
   * @param messageCount - The total number of messages processed through this session.
   * @param createdAt - The date and time when the session was created.
   * @param authorizedAt - The date and time when the session was last authorized.
   */
  constructor(
    readonly campaignId: string,
    readonly sessionId: string,
    readonly proxyId: string,
    readonly secret: string,
    readonly isUpgraded: boolean,
    readonly isRevoked: boolean,
    readonly messageCount: number,
    readonly createdAt: Date,
    readonly authorizedAt: Date
  ) {}

  /**
   * Indicates whether this session is considered 'new'.
   *
   * @returns `true` if the session has processed 0 or 1 messages, `false` otherwise.
   */
  get isNew(): boolean {
    return this.messageCount <= 1
  }
}
