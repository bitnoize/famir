import {
  type CampaignEntity,
  type EnabledProxyEntity,
  type EnabledTargetEntity,
  type SessionEntity,
  type TargetEntity,
} from '@famir/domain'
import { HttpServerContextState } from '@famir/http-server'
import { type HttpMessage } from '@famir/http-tools'

/**
 * Represents the reverse context state.
 *
 * @category none
 */
export interface ReverseContextState extends HttpServerContextState {
  campaign?: CampaignEntity
  proxy?: EnabledProxyEntity
  target?: EnabledTargetEntity
  targets?: TargetEntity[]
  session?: SessionEntity
  message?: HttpMessage
}
