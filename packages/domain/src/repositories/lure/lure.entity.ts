/**
 * Represents the lure entity.
 *
 * @category Lure Repository
 */
export class LureEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends LureEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Type guard to check if a entity is enabled.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is enabled, `false` otherwise.
   */
  static isEnabled = <T extends LureEntity>(entity: T): entity is T & { isEnabled: true } => {
    return entity.isEnabled
  }

  /**
   * Creates a new lure entity instance.
   *
   * @param campaignId - The ID of the campaign this lure belongs to.
   * @param lureId - The unique identifier for the lure.
   * @param path - The URL path for the lure.
   * @param redirectorId - The ID of the redirector that handles this lure.
   * @param isEnabled - The flag indicating if the lure is currently active for request routing.
   * @param sessionCount - The total number of sessions processed through this lure.
   * @param createdAt - The date and time when the lure was created.
   */
  constructor(
    readonly campaignId: string,
    readonly lureId: string,
    readonly path: string,
    readonly redirectorId: string,
    readonly isEnabled: boolean,
    readonly sessionCount: number,
    readonly createdAt: Date
  ) {}
}

/**
 * Represents the enabled lure entity.
 *
 * @category Lure Repository
 */
export interface EnabledLureEntity extends LureEntity {
  /** Guaranteed to be `true` for enabled lures. */
  isEnabled: true
}
