import { HttpBody, HttpConnection, HttpMethod, HttpServerError } from '@famir/domain'
import {
  bowserParse,
  BowserResult,
  HttpBodyWrap,
  HttpHeadersWrap,
  HttpMethodWrap,
  HttpStatusWrap,
  HttpUrlWrap,
  isbot,
} from '@famir/http-tools'
import forwarded from 'forwarded'
import http from 'node:http'
import type { Duplex, Readable, Writable } from 'node:stream'
import WebSocket, { createWebSocketStream } from 'ws'

/**
 * Represents the shared state of an http-server context.
 *
 * This state is passed to all middleware and can be used to share data
 * across the request/connection lifecycle.
 */
export type HttpServerContextState = object

/**
 * Variants of http-server context type.
 */
export type HttpServerContextType = 'normal' | 'websocket'

/**
 * Represents the http-server context of a normal HTTP request or WebSocket connection.
 *
 * Contains all request/response data, utility methods, and lifecycle state.
 * This is the primary object passed to middleware functions.
 */
export interface HttpServerContext {
  /** Associated context type. */
  readonly type: HttpServerContextType

  /** Associated shared state. */
  readonly state: HttpServerContextState

  /** Names of middleware that have already been processed. */
  readonly trace: string[]

  /** Request method wrapper. */
  readonly method: HttpMethodWrap

  /** Request URL wrapper. */
  readonly url: HttpUrlWrap

  /** Request headers wrapper. */
  readonly requestHeaders: HttpHeadersWrap

  /** Request body wrapper. */
  readonly requestBody: HttpBodyWrap

  /** Response status wrapper. */
  readonly status: HttpStatusWrap

  /** Response headers wrapper. */
  readonly responseHeaders: HttpHeadersWrap

  /** Response body wrapper. */
  readonly responseBody: HttpBodyWrap

  /** Readable stream for the request body. */
  readonly requestStream: Readable

  /** Writable stream for the response body. */
  readonly responseStream: Writable

  /**
   * Checks if context type is 'normal'.
   *
   * @throws Error If context type is not 'normal'.
   */
  sureNormal(): void

  /**
   * Checks if context type is 'websocket'.
   *
   * @throws Error If context type is not 'websocket'.
   */
  sureWebsocket(): void

  /**
   * Gets value by key from state.
   */
  getState<T extends HttpServerContextState, K extends keyof T>(key: K): NonNullable<T[K]>

  /**
   * Sets value by key to state.
   */
  setState<T extends HttpServerContextState, K extends keyof T>(key: K, value: T[K]): void

  /**
   * Checks HTTP method and URL pathname.
   *
   * @param method - The single method string or an array of methods to check.
   * @param path - The string path, RegExp pattern to match or array of both.
   * @returns `true` if the current method and pathname matches, `false` otherwise.
   */
  isRoute(method: HttpMethod | HttpMethod[], path: string | RegExp | (string | RegExp)[]): boolean

  /**
   * Loads the request body into memory.
   *
   * @param bodySizeLimit - The maximum body size in bytes.
   * @throws HttpServerError If the body exceeds the size limit.
   */
  loadRequest(bodySizeLimit: number): Promise<void>

  /**
   * Sends the response headers to the client.
   */
  sendHead(): void

  /**
   * Sends the complete response to the client.
   */
  sendResponse(): Promise<void>

  /**
   * Closes the client connection.
   */
  close(): void

  /** Whether processing has completed. */
  readonly isComplete: boolean

  /** Parsed host header. */
  readonly host: string | null

  /** Parsed client IP address. */
  readonly clientIp: string | null

  /** Whether the client is identified as a bot. */
  readonly isBot: boolean

  /** Parsed User-Agent data. */
  readonly userAgent: BowserResult | null

  /** Parsed connection details. */
  readonly connection: HttpConnection

  /** Timestamp when processing started. */
  readonly startTime: number

  /** Timestamp when processing finished. */
  readonly finishTime: number

  /** Total processing time. */
  readonly totalTime: number

  /**
   * Dumps a serializable representation of a context for logging.
   *
   * @returns A plain object with context details.
   */
  dump(): object
}

/**
 * Abstract base class for all http-server contexts.
 *
 * All specific contexts implementations should extend this class to ensure
 * consistent behavior and reduce code duplication.
 *
 * @internal
 */
export abstract class HttpServerBaseContext implements HttpServerContext {
  readonly state: HttpServerContextState = {}

  readonly trace: string[] = []

  readonly method: HttpMethodWrap

  readonly url: HttpUrlWrap

  readonly requestHeaders: HttpHeadersWrap

  readonly requestBody: HttpBodyWrap

  readonly status: HttpStatusWrap

  readonly responseHeaders: HttpHeadersWrap

  readonly responseBody: HttpBodyWrap

  /**
   * Creates a new context instance.
   *
   * @param type - The variant of context type.
   * @param req - The server request object.
   */
  constructor(
    readonly type: HttpServerContextType,
    protected readonly req: http.IncomingMessage
  ) {
    try {
      this.method = HttpMethodWrap.fromReq(req)
      this.url = HttpUrlWrap.fromReq(req)
      this.requestHeaders = HttpHeadersWrap.fromReq(req)
      this.requestBody = HttpBodyWrap.fromScratch()
      this.status = HttpStatusWrap.fromScratch()
      this.responseHeaders = HttpHeadersWrap.fromScratch()
      this.responseBody = HttpBodyWrap.fromScratch()
    } catch (error) {
      throw HttpServerError.badRequest(
        `Bad request`,
        {
          reason: `Create context failed`,
        },
        error
      )
    }
  }

  abstract get requestStream(): Readable

  abstract get responseStream(): Writable

  sureNormal() {
    if (this.type !== 'normal') {
      throw new Error(`Only 'normal' context type allowed`)
    }
  }

  sureWebsocket() {
    if (this.type !== 'websocket') {
      throw new Error(`Only 'websocket' context type allowed`)
    }
  }

  getState<T, K extends keyof T>(key: K): NonNullable<T[K]> {
    const state = this.state as T

    if (state[key] == null) {
      throw new Error(`Context state missing: ${String(key)}`)
    }

    return state[key]
  }

  setState<T, K extends keyof T>(key: K, value: T[K]) {
    const state = this.state as T

    if (state[key]) {
      throw new Error(`Context state exists: ${String(key)}`)
    }

    state[key] = value
  }

  isRoute(method: HttpMethod | HttpMethod[], path: string | RegExp | (string | RegExp)[]): boolean {
    return this.method.is(method) && this.url.isPath(path)
  }

  abstract loadRequest(bodySizeLimit: number): Promise<void>

  abstract sendHead(): void

  abstract sendResponse(): Promise<void>

  abstract close(): void

  abstract get isComplete(): boolean

  #host: string | null | undefined = undefined

  get host(): string | null {
    if (this.#host !== undefined) {
      return this.#host
    }

    const rawProto = this.requestHeaders.getString('X-Forwarded-Proto')
    const rawHost = this.requestHeaders.getString('X-Forwarded-Host')

    if (rawProto && rawHost) {
      const url = new URL(`${rawProto}://${rawHost}`)

      const defaultPort = url.protocol === 'https:' ? '443' : '80'
      const parsedHost = `${url.hostname}:${url.port || defaultPort}`

      this.#host = /^[^:]+:\d+$/.test(parsedHost) ? parsedHost : null
    } else {
      this.#host = null
    }

    return this.#host
  }

  #clientIp: string | null | undefined = undefined

  get clientIp(): string | null {
    if (this.#clientIp !== undefined) {
      return this.#clientIp
    }

    this.#clientIp = forwarded(this.req).at(-1) ?? null

    return this.#clientIp
  }

  #isBot: boolean | undefined = undefined

  get isBot(): boolean {
    if (this.#isBot !== undefined) {
      return this.#isBot
    }

    const value = this.requestHeaders.getString('User-Agent')

    this.#isBot = value ? isbot(value) : true

    return this.#isBot
  }

  #userAgent: BowserResult | null | undefined = undefined

  get userAgent(): BowserResult | null {
    if (this.#userAgent !== undefined) {
      return this.#userAgent
    }

    const value = this.requestHeaders.getString('User-Agent')

    this.#userAgent = value ? bowserParse(value) : null

    return this.#userAgent
  }

  get connection(): HttpConnection {
    const forwardedFor = this.requestHeaders.getArray('X-Forwarded-For')
    const forwardedHost = this.requestHeaders.getString('X-Forwarded-Host')
    const forwardedProto = this.requestHeaders.getString('X-Forwarded-Proto')

    return {
      server_forwarded_for: forwardedFor ? forwardedFor.join(',') : null,
      server_forwarded_host: forwardedHost ?? null,
      server_forwarded_proto: forwardedProto ?? null,
    }
  }

  readonly startTime: number = Date.now()

  finishTime: number = 0

  get totalTime(): number {
    return this.finishTime > this.startTime ? this.finishTime - this.startTime : 0
  }

  dump(): object {
    return {
      type: this.type,
      trace: this.trace,
      method: this.method.get(),
      url: this.url.toRelative(),
      requestHeaders: this.requestHeaders.toObject(),
      requestBody: this.requestBody.length,
      status: this.status.get(),
      responseHeaders: this.responseHeaders.toObject(),
      responseBody: this.responseBody.length,
      isComplete: this.isComplete,
      host: this.host,
      clientIp: this.clientIp,
      isBot: this.isBot,
      userAgent: this.userAgent,
      connection: this.connection,
      totalTime: this.totalTime,
    }
  }

  /**
   * Loads the request body from a readable stream.
   *
   * @param requestStream - The readable stream to read from.
   * @param bodySizeLimit - The maximum body size in bytes.
   * @returns A promise that resolves to the loaded body buffer.
   * @throws HttpServerError If the body exceeds the size limit or an error occurs.
   */
  protected loadRequestBody(requestStream: Readable, bodySizeLimit: number): Promise<HttpBody> {
    return new Promise<HttpBody>((resolve, reject) => {
      const chunks: Buffer[] = []
      let requestBodySize = 0

      requestStream.on('data', (chunk: Buffer) => {
        if (requestBodySize + chunk.length > bodySizeLimit) {
          requestStream.destroy()

          reject(
            HttpServerError.contentTooLarge(`Content too large`, {
              reason: `Request body size limit exceeded`,
              bodySizeLimit,
            })
          )

          return
        }

        chunks.push(chunk)

        requestBodySize += chunk.length
      })

      requestStream.on('end', () => {
        const requestBody = this.parseRawBody(chunks)

        resolve(requestBody)
      })

      requestStream.on('error', (error) => {
        reject(
          HttpServerError.badRequest(
            `Bad request`,
            {
              reason: `Load request body failed`,
            },
            error
          )
        )
      })
    })
  }

  /**
   * Sends the response body to the client.
   *
   * @param responseStream - The writable stream to write to.
   * @param responseBody - The body buffer to send.
   * @returns A promise that resolves when the body has been sent.
   * @throws HttpServerError If sending fails.
   */
  protected sendResponseBody(responseStream: Writable, responseBody: HttpBody): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      responseStream.end(responseBody, (error?: Error) => {
        if (error) {
          reject(
            HttpServerError.internalError(
              `Internal error`,
              {
                reason: `Send response body failed`,
              },
              error
            )
          )

          return
        }

        resolve()
      })
    })
  }

  /**
   * Concatenates buffer chunks into a single Buffer.
   */
  protected parseRawBody(chunks: Buffer[]): HttpBody {
    try {
      return Buffer.concat(chunks)
    } catch {
      return Buffer.alloc(0)
    }
  }
}

/**
 * Represents the http-server context for a normal HTTP requests.
 *
 * Handles standard HTTP request/response lifecycle with full streaming support.
 */
export class HttpServerNormalContext extends HttpServerBaseContext {
  /**
   * Creates a new Normal context.
   *
   * @param req - The server request object.
   * @param res - The server response object.
   */
  constructor(
    req: http.IncomingMessage,
    protected readonly res: http.ServerResponse
  ) {
    super('normal', req)

    this.method.freeze()
    this.url.freeze()
    this.requestHeaders.freeze()

    this.res.on('close', () => {
      this.finishTime = Date.now()
    })
  }

  override get requestStream(): Readable {
    return this.req
  }

  override get responseStream(): Writable {
    return this.res
  }

  override async loadRequest(bodySizeLimit: number): Promise<void> {
    const requestBody = await this.loadRequestBody(this.req, bodySizeLimit)

    this.requestBody.set(requestBody).freeze()
  }

  override sendHead() {
    if (this.status.isUnknown()) {
      throw HttpServerError.internalError(`Internal error`, {
        reason: `Unknown response status`,
        status: this.status.get(),
      })
    }

    this.responseHeaders.forEach((name, value) => {
      this.res.setHeader(name, value)
    })

    this.res.writeHead(this.status.get())

    this.status.freeze()
    this.responseHeaders.freeze()
  }

  override async sendResponse(): Promise<void> {
    this.sendHead()

    await this.sendResponseBody(this.res, this.responseBody.get())

    this.responseBody.freeze()
  }

  override close() {
    if (!this.isComplete) {
      this.res.end()
    }
  }

  override get isComplete(): boolean {
    return this.res.writableEnded
  }
}

/**
 * Represents the http-server context for a WebSocket connections.
 *
 * Handles WebSocket connection lifecycle with duplex streaming support.
 */
export class HttpServerWebSocketContext extends HttpServerBaseContext {
  protected readonly duplexStream: Duplex

  /**
   * Creates a new WebSocket context.
   *
   * @param ws - The WebSocket connection.
   * @param req - The server request object.
   */
  constructor(
    protected readonly ws: WebSocket,
    req: http.IncomingMessage
  ) {
    super('websocket', req)

    this.method.freeze()
    this.url.freeze()
    this.requestHeaders.freeze()
    this.status.set(101).freeze()
    this.responseHeaders.freeze()
    this.responseBody.freeze()

    this.duplexStream = createWebSocketStream(ws)

    this.duplexStream.on('close', () => {
      this.finishTime = Date.now()
    })
  }

  override get requestStream(): Readable {
    return this.duplexStream
  }

  override get responseStream(): Writable {
    return this.duplexStream
  }

  override async loadRequest(bodySizeLimit: number): Promise<void> {
    const requestBody = await this.loadRequestBody(this.req, bodySizeLimit)

    this.requestBody.set(requestBody).freeze()
  }

  override sendHead() {
    throw new Error(`Not implemented for websocket context`)
  }

  override sendResponse(): Promise<void> {
    throw new Error(`Not implemented for websocket context`)
  }

  override close() {
    if (!this.isComplete) {
      this.ws.close()
    }
  }

  override get isComplete(): boolean {
    return this.ws.readyState === WebSocket.CLOSING || this.ws.readyState === WebSocket.CLOSED
  }
}
