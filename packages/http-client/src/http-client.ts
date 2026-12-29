/**
 * Settings for an http-client.
 */
export interface HttpClientSettings {
  /** Timeout for a connection. */
  connectTimeout: number
  /** Simple request timeout. */
  simpleTimeout: number
  /** Stream response timeout. */
  streamTimeout: number
  /** Websocket connection timeout. */
  websocketTimeout: number
  /** Maximum body size in bytes. */
  bodySizeLimit: number
  /** Allow insecure requests. */
  insecure: boolean
}
