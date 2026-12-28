import { createError, toWebRequest, type H3Event } from 'h3'
import { AuthConfigurationError } from '../auth/config'
import { authorizeOwner } from '../auth/owner'
import { getRuntimeAuth, type AuthRuntime } from '../auth/runtime'

export type RuntimeAuthResolver = () => AuthRuntime

function statusText(status: 401 | 403 | 503): string {
  if (status === 401) return 'Unauthorized'
  if (status === 403) return 'Forbidden'
  return 'Service Unavailable'
}

export function createRequireOwner(resolveRuntime: RuntimeAuthResolver = getRuntimeAuth) {
  return async function requireOwner(event: H3Event) {
    let runtime: AuthRuntime
    try {
      runtime = resolveRuntime()
    } catch (error) {
      if (error instanceof AuthConfigurationError) {
        throw createError({
          statusCode: 503,
          statusMessage: 'Service Unavailable',
          message: 'Authentication is not configured.',
        })
      }
      throw error
    }

    const request = toWebRequest(event)
    const result = await authorizeOwner({
      auth: runtime.auth,
      headers: request.headers,
      allowedEmails: runtime.config.allowedEmails,
    })

    if (!result.ok) {
      throw createError({
        statusCode: result.status,
        statusMessage: statusText(result.status),
        message: result.message,
      })
    }

    return result.session
  }
}

export const requireOwner = createRequireOwner()
