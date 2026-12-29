import { SessionEntity } from './session.entity.js'

/**
 * DI token for a session repository implementation.
 *
 * @category Session Repository
 */
export const SESSION_REPOSITORY = Symbol('SessionRepository')

/**
 * Defines the public contract for a session repository.
 *
 * A session tracks a user's interaction with the mirror, including
 * their assigned proxy, upgrade status, and message count.
 *
 * @category Session Repository
 */
export interface SessionRepository {
  /**
   * Creates a new session.
   *
   * The session is automatically assigned to a random enabled proxy.
   *
   * @param campaignId - The ID of the campaign to create the session in.
   * @returns The newly created session entity.
   * @throws DatabaseError If the campaign does not exist.
   * @throws DatabaseError If no enabled proxies are available.
   * @throws DatabaseError If the data validation fails.
   */
  create(campaignId: string): Promise<SessionEntity>

  /**
   * Reads the session by its ID.
   *
   * @param campaignId - The ID of the campaign containing the session.
   * @param sessionId - The session ID to read.
   * @returns The session entity, or `null` if the session is not found.
   * @throws DatabaseError If the data validation fails.
   */
  read(campaignId: string, sessionId: string): Promise<SessionEntity | null>

  /**
   * Authorizes the session by its ID.
   *
   * If the session proxy is disabled, re-assigns it to a random enabled proxy.
   *
   * @param campaignId - The ID of the campaign containing the session.
   * @param sessionId - The session ID to authorize.
   * @returns The authorized session entity.
   * @throws DatabaseError If the campaign does not exist.
   * @throws DatabaseError If the session does not exist.
   * @throws DatabaseError If the session is revoked.
   * @throws DatabaseError If no enabled proxies are available.
   * @throws DatabaseError If the data validation fails.
   */
  auth(campaignId: string, sessionId: string): Promise<SessionEntity>

  /**
   * Upgrades the session by its ID and secret.
   *
   * @param campaignId - The ID of the campaign containing the session.
   * @param lureId - The Lure ID through which the session is upgraded.
   * @param sessionId - The session ID to upgrade.
   * @param secret - The session secret.
   * @throws DatabaseError If the campaign does not exist.
   * @throws DatabaseError If the lure does not exist.
   * @throws DatabaseError If the session does not exist.
   * @throws DatabaseError If the secret does not match.
   * @throws DatabaseError If the session is revoked.
   * @throws DatabaseError If the data validation fails.
   */
  upgrade(campaignId: string, lureId: string, sessionId: string, secret: string): Promise<void>

  /**
   * Revoking a session and stopping authorization.
   *
   * @param campaignId - The ID of the campaign containing the session.
   * @param sessionId - The session ID to revoke.
   * @throws DatabaseError If the campaign does not exist.
   * @throws DatabaseError If the session does not exist.
   * @throws DatabaseError If the data validation fails.
   */
  revoke(campaignId: string, sessionId: string): Promise<void>

  /**
   * Lists campaign session history.
   *
   * Sessions are ordered by auth time (newest first).
   *
   * @param campaignId - The ID of the campaign to list sessions for.
   * @param offset - Offset on the number of records.
   * @param limit - Limit on the number of records.
   * @returns The array of session entities, or `null` if the campaign does not exist.
   * @throws DatabaseError If the data validation fails.
   */
  list(campaignId: string, offset: number, limit: number): Promise<SessionEntity[] | null>
}
