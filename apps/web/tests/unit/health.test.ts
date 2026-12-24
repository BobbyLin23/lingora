import { describe, expect, it, vi } from 'vitest'

declare global {
  const defineEventHandler: <T>(handler: T) => T
}

vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)

const { default: handler } = await import('../../server/api/health.get')

describe('health route', () => {
  it('reports ok', () => {
    expect((handler as () => unknown)()).toEqual({ status: 'ok' })
  })
})
