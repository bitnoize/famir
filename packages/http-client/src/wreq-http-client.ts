import { DIContainer } from '@famir/common'
import {
  HTTP_CLIENT,
  HttpBody,
  HttpClient,
  HttpClientError,
  HttpClientSimpleResult,
  HttpClientStreamResult,
  HttpClientWebSocketResult,
  HttpHeaders,
  HttpMethod,
  LifecycleError,
  Logger,
  LOGGER,
} from '@famir/domain'
import { PassThrough, pipeline, Readable } from 'node:stream'
import { fetch, websocket, WebSocket, Headers as WreqHeaders } from 'wreq-js'
import { HttpClientStreamLimiter } from './http-client-stream-limiter.js'
import { HttpClientSettings } from './http-client.js'
import { WreqHttpClientWebSocket } from './wreq-http-client-websocket.js'

/**
 * Options for a Wreq http-client.
 */
export type WreqHttpClientOptions = HttpClientSettings

/**
 * Wreq-based http-client implementation.
 *
 * Uses the high-performance wreq-js library.
 */
export class WreqHttpClient implements HttpClient {
  /**
   * Registers the http-client as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer, settings?: Partial<HttpClientSettings>) {
    container.registerSingleton<HttpClient>(
      HTTP_CLIENT,
      (c) => new this(c.resolve<Logger>(LOGGER), settings)
    )
  }

  /** Built http-client options. */
  protected readonly options: WreqHttpClientOptions

  /**
   * Creates a new http-client instance.
   *
   * @param logger - The logger instance.
   * @param settings - The optional settings object.
   */
  constructor(
    protected readonly logger: Logger,
    settings: Partial<HttpClientSettings> = {}
  ) {
    this.options = this.buildOptions(settings)
  }

  async simple(
    proxy: string,
    method: HttpMethod,
    url: string,
    requestHeaders: HttpHeaders,
    requestBody: HttpBody
  ): Promise<HttpClientSimpleResult> {
    const startTime = Date.now()
    const ac = new AbortController()

    const connectTimer = setTimeout(() => {
      ac.abort(HttpClientError.gatewayTimeout(`Connect timeout`))
    }, this.options.connectTimeout)

    const simpleTimer = setTimeout(() => {
      ac.abort(HttpClientError.gatewayTimeout(`Simple timeout`))
    }, this.options.simpleTimeout)

    try {
      const response = await fetch(url, {
        method,
        headers: this.toWreqHeaders(requestHeaders),
        body: this.isGET(method) ? null : requestBody,
        proxy,
        signal: ac.signal,
        timeout: this.options.simpleTimeout + 1000,
        redirect: 'manual',
        insecure: this.options.insecure,
        ...this.profileOptions,
      })

      clearTimeout(connectTimer)

      const chunks: Uint8Array[] = []

      const stream = response.body

      if (stream) {
        const reader = stream.getReader()

        let receivedBytes = 0

        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        while (true) {
          const { done, value } = await reader.read()

          if (done) break

          if (receivedBytes + value.byteLength > this.options.bodySizeLimit) {
            await reader.cancel()

            ac.abort(HttpClientError.badGateway(`Response body size limit exceeded`))

            break
          }

          receivedBytes += value.byteLength

          chunks.push(value)
        }
      }

      const responseBody = Buffer.concat(chunks)

      if (method !== 'HEAD' && response.status !== 204 && response.status !== 304) {
        response.headers.set('content-length', responseBody.length.toString())
        response.headers.delete('content-encoding')
      }

      const responseHeaders = this.fromWreqHeaders(response.headers)

      return {
        error: null,
        status: response.status,
        responseHeaders,
        responseBody,
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    } catch (error) {
      const normError: unknown = ac.signal.aborted ? ac.signal.reason : error

      const wrapError = HttpClientError.wrap(normError, {
        method: 'simple',
        params: {
          proxy,
          method,
          url,
          requestHeaders,
          requestBody: requestBody.length,
        },
      })

      return {
        error: wrapError,
        status: wrapError.status,
        responseHeaders: {},
        responseBody: Buffer.alloc(0),
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    } finally {
      clearTimeout(connectTimer)
      clearTimeout(simpleTimer)
    }
  }

  async stream(
    proxy: string,
    method: HttpMethod,
    url: string,
    requestHeaders: HttpHeaders,
    requestBody: HttpBody
  ): Promise<HttpClientStreamResult> {
    const startTime = Date.now()
    const ac = new AbortController()

    let originalStream: Readable | undefined
    let responseStream: HttpClientStreamLimiter | undefined

    const connectTimer = setTimeout(() => {
      ac.abort(HttpClientError.gatewayTimeout(`Connect timeout`))
    }, this.options.connectTimeout)

    const streamTimer = setTimeout(() => {
      const error = HttpClientError.gatewayTimeout(`Stream timeout`)

      if (responseStream && !responseStream.destroyed) {
        responseStream.destroy(error)
      }

      ac.abort(error)
    }, this.options.streamTimeout)

    try {
      const response = await fetch(url, {
        method,
        headers: this.toWreqHeaders(requestHeaders),
        body: this.isGET(method) ? null : requestBody,
        proxy,
        signal: ac.signal,
        timeout: this.options.streamTimeout + 1000,
        redirect: 'manual',
        insecure: this.options.insecure,
        compress: false,
        ...this.profileOptions,
      })

      clearTimeout(connectTimer)

      const te = response.headers.get('transfer-encoding')
      if (te && te.toLowerCase() === 'chunked') {
        response.headers.delete('content-length')
      }

      const responseHeaders = this.fromWreqHeaders(response.headers)

      originalStream = response.body ? Readable.fromWeb(response.body) : Readable.from([])

      responseStream = new HttpClientStreamLimiter(this.options.bodySizeLimit)

      pipeline(originalStream, responseStream, (error) => {
        if (error) {
          clearTimeout(streamTimer)
        }
      })

      const clearStreamTimeout = () => {
        clearTimeout(streamTimer)
      }

      responseStream
        .on('close', clearStreamTimeout)
        .on('error', clearStreamTimeout)
        .on('end', clearStreamTimeout)

      return {
        error: null,
        status: response.status,
        responseHeaders,
        responseStream,
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    } catch (error) {
      clearTimeout(connectTimer)
      clearTimeout(streamTimer)

      if (originalStream && !originalStream.destroyed) {
        originalStream.destroy()
      }

      if (responseStream && !responseStream.destroyed) {
        responseStream.destroy()
      }

      const normError: unknown = ac.signal.aborted ? ac.signal.reason : error

      const wrapError = HttpClientError.wrap(normError, {
        method: 'stream',
        params: {
          proxy,
          method,
          url,
          requestHeaders,
          requestBody: requestBody.length,
        },
      })

      return {
        error: wrapError,
        status: wrapError.status,
        responseHeaders: {},
        responseStream: Readable.from([]),
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    }
  }

  async websocket(
    proxy: string,
    url: string,
    requestHeaders: HttpHeaders
  ): Promise<HttpClientWebSocketResult> {
    const startTime = Date.now()

    let ws: WebSocket | undefined
    let socket: WreqHttpClientWebSocket | undefined

    const websocketTimer = setTimeout(() => {
      if (socket && !socket.destroyed) {
        socket.destroy(HttpClientError.gatewayTimeout(`Websocket timeout`))
      }
    }, this.options.websocketTimeout)

    try {
      ws = await websocket(url, {
        headers: this.toWreqHeaders(requestHeaders),
        proxy,
        //closeTimeout: 1000,
        ...this.profileOptions,
      })

      socket = new WreqHttpClientWebSocket(ws, this.options.bodySizeLimit)

      const clearWebsocketTimeout = () => {
        clearTimeout(websocketTimer)
      }

      socket
        .on('close', clearWebsocketTimeout)
        .on('error', clearWebsocketTimeout)
        .on('end', clearWebsocketTimeout)

      return {
        error: null,
        socket,
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    } catch (error) {
      clearTimeout(websocketTimer)

      if (socket && !socket.destroyed) {
        socket.destroy()
      } else if (ws) {
        try {
          ws.close()
        } catch {
          // ignore
        }
      }

      const wrappedError = HttpClientError.wrap(error, {
        method: 'websocket',
        params: {
          proxy,
          url,
          requestHeaders,
        },
      })

      const empty = new PassThrough()
      empty.end()

      return {
        error: wrappedError,
        socket: empty,
        connection: {
          client_total_time: Date.now() - startTime,
        },
      }
    }
  }

  private isGET(method: HttpMethod): boolean {
    return ['GET', 'HEAD'].includes(method)
  }

  private fromWreqHeaders(wreqHeaders: WreqHeaders): HttpHeaders {
    const result: HttpHeaders = {}

    wreqHeaders.entries().forEach(([name, value]) => {
      if (result[name] != null) {
        const existing = result[name]

        result[name] = Array.isArray(existing) ? [...existing, value] : [existing, value]
      } else {
        result[name] = value
      }
    })

    return result
  }

  private toWreqHeaders(headers: HttpHeaders): [string, string][] {
    const result: [string, string][] = []

    Object.entries(headers).forEach(([name, value]) => {
      if (value == null) {
        return
      }

      if (Array.isArray(value)) {
        value.forEach((val) => {
          result.push([name, val])
        })
      } else {
        result.push([name, value])
      }
    })

    return result
  }

  private profileOptions = {
    browser: 'chrome_149',
    os: 'windows',
  } as const

  private buildOptions(settings: Partial<HttpClientSettings>): WreqHttpClientOptions {
    const options: WreqHttpClientOptions = {
      connectTimeout: settings.connectTimeout ?? 10 * 1000,
      simpleTimeout: settings.simpleTimeout ?? 60 * 1000,
      streamTimeout: settings.streamTimeout ?? 60 * 1000,
      websocketTimeout: settings.websocketTimeout ?? 60 * 1000,
      bodySizeLimit: settings.bodySizeLimit ?? 10 * 1024 * 1024,
      insecure: settings.insecure ?? false,
    }

    const errors: string[] = []

    if (
      !Number.isInteger(options.connectTimeout) ||
      options.connectTimeout < 100 ||
      options.connectTimeout > 60 * 1000
    ) {
      errors.push(`Wrong connectTimeout setting`)
    }

    if (
      !Number.isInteger(options.simpleTimeout) ||
      options.simpleTimeout < 1000 ||
      options.simpleTimeout > 300 * 1000 ||
      options.simpleTimeout <= options.connectTimeout
    ) {
      errors.push(`Wrong simpleTimeout setting`)
    }

    if (
      !Number.isInteger(options.streamTimeout) ||
      options.streamTimeout < 1000 ||
      options.streamTimeout > 3600 * 1000 ||
      options.streamTimeout <= options.connectTimeout
    ) {
      errors.push(`Wrong streamTimeout setting`)
    }

    if (
      !Number.isInteger(options.websocketTimeout) ||
      options.websocketTimeout < 1000 ||
      options.websocketTimeout > 3600 * 1000
    ) {
      errors.push(`Wrong websocketTimeout setting`)
    }

    if (
      !Number.isInteger(options.bodySizeLimit) ||
      options.bodySizeLimit < 1024 ||
      options.bodySizeLimit > 1024 * 1024 * 1024
    ) {
      errors.push(`Wrong bodySizeLimit setting`)
    }

    if (errors.length > 0) {
      throw LifecycleError.create(`Build options failed`, {
        service: 'http-client',
        errors,
      })
    }

    return options
  }
}
