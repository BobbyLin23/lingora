import { createError, defineEventHandler, toWebRequest } from 'h3'
import { AuthConfigurationError } from '../../auth/config'
import { getRuntimeAuth } from '../../auth/runtime'

export default defineEventHandler(async (event) => {
  let auth
  try {
    auth = getRuntimeAuth().auth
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

  return auth.handler(toWebRequest(event))
})
