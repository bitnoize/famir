import {
  HttpBody,
  HttpConnection,
  HttpDuplexStream,
  HttpHeaders,
  HttpMethod,
  HttpReadableStream,
} from '../../http-proto.js'
import { HttpClientError } from './http-client.error.js'

/**
 * DI token for an http-client implementation.
 *
 * @category HttpClient Service
 */
export const HTTP_CLIENT = Symbol('HttpClient')

/**
 * Base result for a successful HTTP interaction.
 *
 * @category HttpClient Service
 */
interface HttpClientBaseResult {
  readonly error: HttpClientError | null
  readonly connection: HttpConnection
}

/**
 * Simple response result with the full body in memory.
 *
 * @category HttpClient Service
 */
export interface HttpClientSimpleResult extends HttpClientBaseResult {
  readonly status: number
  readonly responseHeaders: HttpHeaders
  readonly responseBody: HttpBody
}

/**
 * Streaming response result with a readable stream.
 *
 * @category HttpClient Service
 */
export interface HttpClientStreamResult extends HttpClientBaseResult {
  readonly status: number
  readonly responseHeaders: HttpHeaders
  readonly responseStream: HttpReadableStream
}

/**
 * WebSocket result.
 *
 * @category HttpClient Service
 */
export interface HttpClientWebSocketResult extends HttpClientBaseResult {
  readonly socket: HttpDuplexStream
}

/**
 * Defines the public contract for an http-client.
 *
 * Designed to not throw exceptions, but always return a result
 * with an optional `error` attribute.
 *
 * @category HttpClient Service
 */
export interface HttpClient {
  /**
   * Performs a simple HTTP request and returns a simple response.
   *
   * Both the request body and response body are fully loaded into memory.
   *
   * @param proxy - The proxy URL.
   * @param method - The request method.
   * @param url - The target URL.
   * @param requestHeaders - The request headers to send.
   * @param requestBody - The request body as a Buffer.
   * @returns The result object containing the response and error details.
   */
  simple(
    proxy: string,
    method: HttpMethod,
    url: string,
    requestHeaders: HttpHeaders,
    requestBody: HttpBody
  ): Promise<HttpClientSimpleResult>

  /**
   * Performs a simple HTTP request and returns a streaming response.
   *
   * The request body is fully loaded into memory, but the response is streamed,
   *
   * @param proxy - The proxy URL.
   * @param method - The request method.
   * @param url - The target URL.
   * @param requestHeaders - The request headers to send.
   * @param requestBody - The request body as a Buffer.
   * @returns The result object containing the response and error details.
   */
  stream(
    proxy: string,
    method: HttpMethod,
    url: string,
    requestHeaders: HttpHeaders,
    requestBody: HttpBody
  ): Promise<HttpClientStreamResult>

  /**
   * Performs a websocket connection.
   *
   * @param proxy - The proxy URL.
   * @param url - The target URL.
   * @param requestHeaders - The request headers to send.
   * @returns The result object containing the response and error details.
   */
  websocket(
    proxy: string,
    url: string,
    requestHeaders: HttpHeaders
  ): Promise<HttpClientWebSocketResult>
}
