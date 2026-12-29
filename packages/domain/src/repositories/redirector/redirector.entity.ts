import { RedirectorParams } from './redirector.js'

/**
 * Represents the redirector entity.
 *
 * @category Redirector Repository
 */
export class RedirectorEntity {
  /**
   * Type guard to filter out null entities from a list.
   *
   * @param entity - The entity to check.
   * @returns `true` if the entity is not null, `false` otherwise.
   */
  static isNotNull = <T extends RedirectorEntity>(entity: T | null): entity is T => {
    return entity != null
  }

  /**
   * Creates a new redirector entity instance.
   *
   * @param campaignId - The ID of the campaign this redirector belongs to.
   * @param redirectorId - The unique identifier for the redirector.
   * @param page - The page template.
   * @param fields - The list of required field names for this redirector.
   * @param lureCount - The total number of lures pointing to this redirector.
   * @param createdAt - The date and time when the redirector was created.
   */
  constructor(
    readonly campaignId: string,
    readonly redirectorId: string,
    readonly page: string,
    readonly fields: string[],
    readonly lureCount: number,
    readonly createdAt: Date
  ) {}

  /**
   * Indicates whether this redirector is 'loose'.
   *
   * A loose redirector has no required fields and accepts any parameters
   * without validation. This is useful for simple redirectors that don't
   * need to collect specific data.
   *
   * @returns `true` if there are no required fields, `false` otherwise.
   */
  get isLoose(): boolean {
    return this.fields.length === 0
  }

  /**
   * Checks if the provided parameters satisfy all required fields.
   *
   * If the redirector is loose (`isLoose === true`), this method always returns `true`.
   * Otherwise, it checks that every required field exists in the parameters
   * and has a non-null, non-empty string value.
   *
   * @param params - The key-value parameters to validate.
   * @returns `true` if all required fields are present and have values, `false` otherwise.
   */
  checkParams(params: RedirectorParams): boolean {
    if (this.isLoose) {
      return true
    }

    return this.fields.every((field) => {
      const value = params[field]
      return value != null && value.length > 0
    })
  }
}
