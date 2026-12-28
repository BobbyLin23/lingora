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

  let response: Response
  try {
    response = await auth.handler(toWebRequest(event))
  } catch {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Authentication is unavailable.',
    })
  }

  if (response.status >= 500) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Authentication is unavailable.',
    })
  }

  return response
})
