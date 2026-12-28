import { afterEach, describe, expect, it } from 'vitest'

const { default: handler } = await import('../../server/api/auth/[...all]')
const { resetRuntimeAuthForTests } = await import('../../server/auth/runtime')
const authHandler = handler as (event: unknown) => Promise<unknown>

const AUTH_ENV_KEYS = [
  'DATABASE_URL',
  'BETTER_AUTH_URL',
  'BETTER_AUTH_SECRET',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'ALLOWED_EMAILS',
]

const originalEnv = new Map(AUTH_ENV_KEYS.map((key) => [key, process.env[key]]))

afterEach(() => {
  for (const key of AUTH_ENV_KEYS) {
    const value = originalEnv.get(key)
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  resetRuntimeAuthForTests()
})

describe('auth route', () => {
  it('fails closed with 503 when server auth configuration is missing', async () => {
    for (const key of AUTH_ENV_KEYS) delete process.env[key]
    resetRuntimeAuthForTests()

    await expect(authHandler(undefined)).rejects.toMatchObject({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Authentication is not configured.',
    })
  })
})
