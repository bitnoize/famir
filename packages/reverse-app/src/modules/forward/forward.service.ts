import { DIContainer } from '@famir/common'
import {
  HTTP_CLIENT,
  HttpBody,
  HttpClient,
  HttpClientSimpleResult,
  HttpClientStreamResult,
  HttpClientWebSocketResult,
  HttpHeaders,
  HttpMethod,
} from '@famir/domain'

/**
 * DI token for the forward service.
 *
 * @category Forward
 */
export const FORWARD_SERVICE = Symbol('ForwardService')

/**
 * Represents the forward service.
 *
 * @category Forward
 */
export class ForwardService {
  /**
   * Registers the service as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<ForwardService>(
      FORWARD_SERVICE,
      (c) => new this(c.resolve<HttpClient>(HTTP_CLIENT))
    )
  }

  /**
   * Creates a new service instance.
   *
   * @param httpClient - The http-client instance.
   */
  constructor(protected readonly httpClient: HttpClient) {}

  async simple(data: {
    proxy: string
    method: HttpMethod
    url: string
    requestHeaders: HttpHeaders
    requestBody: HttpBody
  }): Promise<HttpClientSimpleResult> {
    return await this.httpClient.simple(
      data.proxy,
      data.method,
      data.url,
      data.requestHeaders,
      data.requestBody
    )
  }

  async stream(data: {
    proxy: string
    method: HttpMethod
    url: string
    requestHeaders: HttpHeaders
    requestBody: HttpBody
  }): Promise<HttpClientStreamResult> {
    return await this.httpClient.stream(
      data.proxy,
      data.method,
      data.url,
      data.requestHeaders,
      data.requestBody
    )
  }

  async websocket(data: {
    proxy: string
    url: string
    requestHeaders: HttpHeaders
  }): Promise<HttpClientWebSocketResult> {
    return await this.httpClient.websocket(data.proxy, data.url, data.requestHeaders)
  }
}
