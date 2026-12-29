import { DIContainer } from '@famir/common'
import { Logger, LOGGER, TEMPLATER, Templater, Validator, VALIDATOR } from '@famir/domain'
import {
  HTTP_SERVER_ASSETS,
  HTTP_SERVER_ROUTER,
  type HttpServerAssets,
  type HttpServerRouter,
} from '@famir/http-server'
import { pipeline } from 'node:stream/promises'
import { REVERSE_TENANT_SWITCH, ReverseTenantSwitch } from '../../reverse-tenant-switch.js'
import { BaseController, ReverseDispatchHttpType } from '../base/index.js'
import { FORWARD_SERVICE, type ForwardService } from './forward.service.js'

/**
 * DI token for the forward controller.
 *
 * @category Forward
 */
export const FORWARD_CONTROLLER = Symbol('ForwardController')

/**
 * Represents the forward controller.
 *
 * @category Forward
 */
export class ForwardController extends BaseController {
  /**
   * Registers the controller as a singleton in the DI container.
   *
   * @param container - The DI container to register in.
   */
  static register(container: DIContainer) {
    container.registerSingleton<ForwardController>(
      FORWARD_CONTROLLER,
      (c) =>
        new this(
          c.resolve<Validator>(VALIDATOR),
          c.resolve<Logger>(LOGGER),
          c.resolve<Templater>(TEMPLATER),
          c.resolve<HttpServerAssets>(HTTP_SERVER_ASSETS),
          c.resolve<HttpServerRouter>(HTTP_SERVER_ROUTER),
          c.resolve<ReverseTenantSwitch>(REVERSE_TENANT_SWITCH),
          c.resolve<ForwardService>(FORWARD_SERVICE)
        )
    )
  }

  /**
   * Resolves the controller from the DI container.
   *
   * @param container - The DI container to resolve from.
   * @returns The controller instance.
   */
  static resolve(container: DIContainer) {
    return container.resolve<ForwardController>(FORWARD_CONTROLLER)
  }

  /**
   * Creates a new controller instance.
   *
   * @param validator - The validator instance.
   * @param logger - The logger instance.
   * @param templater - The templater instance.
   * @param assets - The assets instance.
   * @param router - The router instance.
   * @param tenantSwitch - The tenant switch instance.
   * @param forwardService - The forward service instance.
   */
  constructor(
    validator: Validator,
    logger: Logger,
    templater: Templater,
    assets: HttpServerAssets,
    router: HttpServerRouter,
    tenantSwitch: ReverseTenantSwitch,
    protected readonly forwardService: ForwardService
  ) {
    super(validator, logger, templater, assets, router, tenantSwitch)
  }

  main(): this {
    this.router.add('forward-main', async (ctx, next) => {
      const message = this.getState(ctx, 'message')

      message.ready()

      await this.dispatchMain[message.type](ctx, next)
    })

    return this
  }

  hook(): this {
    this.router.add('forward-hook', async (ctx, next) => {
      const target = this.getState(ctx, 'target')

      if (target.label) {
        const hook = this.tenantSwitch.find('forward', target.label)

        await hook(ctx, next)
      } else {
        await next()
      }
    })

    return this
  }

  private dispatchMain: ReverseDispatchHttpType = {
    'normal-simple': async (ctx, next) => {
      const proxy = this.getState(ctx, 'proxy')
      const message = this.getState(ctx, 'message')

      await ctx.loadRequest()

      message.method.set(ctx.method.get())
      message.url.merge(ctx.url.toObject())
      message.requestHeaders.merge(ctx.requestHeaders.toObject())
      message.requestBody.set(ctx.requestBody.get())
      message.mergeConnection(ctx.connection)

      message.runRequestHeadInterceptors().runRequestBodyInterceptors()

      const result = await this.forwardService.simple({
        proxy: proxy.url,
        method: message.method.get(),
        url: message.url.toAbsolute(),
        requestHeaders: message.requestHeaders.toObject(),
        requestBody: message.requestBody.get(),
      })

      message.status.set(result.status)
      message.responseHeaders.merge(result.responseHeaders)
      message.responseBody.set(result.responseBody)
      message.mergeConnection(result.connection)

      if (result.error) {
        message.addError(result.error, ['forward', 'normal-simple'])

        await this.sendErrorPage(ctx, result.error, true)
      } else {
        message.runResponseHeadInterceptors().runResponseBodyInterceptors()

        ctx.status.set(message.status.get())
        ctx.responseHeaders.merge(message.responseHeaders.toObject())
        ctx.responseBody.set(message.responseBody.get())

        await ctx.sendResponse()
      }

      await next()
    },

    'normal-stream': async (ctx, next) => {
      const proxy = this.getState(ctx, 'proxy')
      const message = this.getState(ctx, 'message')

      await ctx.loadRequest()

      message.method.set(ctx.method.get())
      message.url.merge(ctx.url.toObject())
      message.requestHeaders.merge(ctx.requestHeaders.toObject())
      message.requestBody.set(ctx.requestBody.get())
      message.mergeConnection(ctx.connection)

      message.runRequestHeadInterceptors().runRequestBodyInterceptors()

      const result = await this.forwardService.stream({
        proxy: proxy.url,
        method: message.method.get(),
        url: message.url.toAbsolute(),
        requestHeaders: message.requestHeaders.toObject(),
        requestBody: message.requestBody.get(),
      })

      message.status.set(result.status)
      message.responseHeaders.merge(result.responseHeaders)
      message.mergeConnection(result.connection)

      if (result.error) {
        message.addError(result.error, ['forward', 'normal-stream'])

        await this.sendErrorPage(ctx, result.error, false)
      } else {
        message.runResponseHeadInterceptors()

        ctx.status.set(message.status.get())
        ctx.responseHeaders.merge(message.responseHeaders.toObject())

        ctx.sendHead()

        try {
          await pipeline(
            result.responseStream,
            ...message.getResponseTransforms(),
            ctx.responseStream
          )
        } catch (error) {
          message.addError(error, ['forward', 'normal-stream', 'pipeline'])

          ctx.close()
        }
      }

      await next()
    },

    'websocket': async (ctx, next) => {
      const proxy = this.getState(ctx, 'proxy')
      const message = this.getState(ctx, 'message')

      message.method.set(ctx.method.get())
      message.url.merge(ctx.url.toObject())
      message.requestHeaders.merge(ctx.requestHeaders.toObject())
      //message.requestBody.set(ctx.requestBody.get())
      message.status.set(ctx.status.get())
      //message.responseHeaders.merge(ctx.responseHeaders.toObject())
      //message.responseBody.set(ctx.responseBody.get())
      message.mergeConnection(ctx.connection)

      message.runRequestHeadInterceptors()

      const result = await this.forwardService.websocket({
        proxy: proxy.url,
        url: message.url.toAbsolute(),
        requestHeaders: message.requestHeaders.toObject(),
      })

      message.mergeConnection(result.connection)

      if (result.error) {
        message.addError(result.error, ['forward', 'websocket'])

        await this.sendErrorPage(ctx, result.error, false)
      } else {
        try {
          await Promise.allSettled([
            pipeline(result.socket, ...message.getResponseTransforms(), ctx.responseStream),

            pipeline(ctx.requestStream, ...message.getRequestTransforms(), result.socket),
          ])
        } catch (error) {
          message.addError(error, ['forward', 'websocket', 'pipeline'])

          ctx.close()
        }
      }

      await next()
    },
  }
}
