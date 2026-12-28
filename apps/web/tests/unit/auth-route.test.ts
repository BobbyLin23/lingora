import { createApp, toWebHandler } from 'h3'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthConfigurationError } from '../../server/auth/config'

const runtimeMock = vi.hoisted(() => ({ getRuntimeAuth: vi.fn() }))

vi.mock('../../server/auth/runtime', () => ({
  getRuntimeAuth: runtimeMock.getRuntimeAuth,
}))

const { default: handler } = await import('../../server/api/auth/[...all]')
const webHandler = toWebHandler(createApp().use(handler))

afterEach(() => {
  runtimeMock.getRuntimeAuth.mockReset()
})

describe('auth route', () => {
  it('fails closed with 503 when server auth configuration is missing', async () => {
    runtimeMock.getRuntimeAuth.mockImplementation(() => {
      throw new AuthConfigurationError('missing configuration')
    })

    const response = await webHandler(new Request('http://localhost/api/auth/get-session'))
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ statusCode: 503 })
  })

  it('maps database errors and 500 responses to 503 without leaking details', async () => {
    runtimeMock.getRuntimeAuth.mockReturnValue({
      auth: {
        handler: async () => {
          throw new Error('connect ECONNREFUSED neon.internal')
        },
      },
      config: { allowedEmails: new Set() },
    })
    const thrown = await webHandler(new Request('http://localhost/api/auth/get-session'))
    expect(thrown.status).toBe(503)
    expect(await thrown.text()).not.toContain('neon.internal')

    runtimeMock.getRuntimeAuth.mockReturnValue({
      auth: {
        handler: async () => new Response('database leaked detail', { status: 500 }),
      },
      config: { allowedEmails: new Set() },
    })
    const errored = await webHandler(new Request('http://localhost/api/auth/get-session'))
    expect(errored.status).toBe(503)
    expect(await errored.text()).not.toContain('database leaked detail')
  })
})
