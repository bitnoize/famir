import { DIContainer } from '@famir/common'
import http from 'node:http'
import type WebSocket from 'ws'
import {
  HttpServerContext,
  HttpServerContextOptions,
  HttpServerNormalContext,
  HttpServerWebSocketContext,
} from './http-server-context.js'

/**
 * DI token for an http-server context factory implementation.
 */
export const HTTP_SERVER_CONTEXT_FACTORY = Symbol('HttpServerContextFactory')

/**
 * Represents the http-server context factory.
 *
 * Separates context creation logic from the main server implementation.
 */
export class HttpServerContextFactory {
  /**
   * Registers the context factory as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<HttpServerContextFactory>(
      HTTP_SERVER_CONTEXT_FACTORY,
      () => new this()
    )
  }

  /**
   * Creates a context for a normal HTTP request.
   *
   * @param req - The server request object.
   * @param res - The server response object.
   * @param options - The server context settings object.
   * @returns The created HTTP context.
   */
  createNormal(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    options: HttpServerContextOptions
  ): HttpServerContext {
    return new HttpServerNormalContext(req, res, options)
  }

  /**
   * Creates a context for a WebSocket connection.
   *
   * @param ws - The WebSocket connection.
   * @param req - The server request object.
   * @returns The created HTTP context.
   */
  createWebSocket(
    ws: WebSocket,
    req: http.IncomingMessage,
    options: HttpServerContextOptions
  ): HttpServerContext {
    return new HttpServerWebSocketContext(ws, req, options)
  }
}
