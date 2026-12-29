import { HttpMode, HttpType, TargetAccessLevel } from '@famir/domain'
import { HttpServerMiddleware } from '@famir/http-server'

/**
 * Represents the reverse dispatch table by HTTP mode.
 *
 * @category none
 */
export type ReverseDispatchHttpMode = Record<HttpMode, HttpServerMiddleware>

/**
 * Represents the reverse dispatch table by HTTP type.
 *
 * @category none
 */
export type ReverseDispatchHttpType = Record<HttpType, HttpServerMiddleware>

/**
 * Represents the reverse dispatch table by target access level.
 *
 * @category none
 */
export type ReverseDispatchTargetAccessLevel = Record<TargetAccessLevel, HttpServerMiddleware>
