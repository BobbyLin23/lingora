import { afterEach, describe, expect, it, vi } from 'vitest'

vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)

const { default: handler } = await import('../../server/api/version.get')
const versionHandler = handler as () => { commit: string | null }

const originalRailwaySha = process.env.RAILWAY_GIT_COMMIT_SHA
const originalAppSha = process.env.APP_COMMIT_SHA

afterEach(() => {
  if (originalRailwaySha === undefined) delete process.env.RAILWAY_GIT_COMMIT_SHA
  else process.env.RAILWAY_GIT_COMMIT_SHA = originalRailwaySha
  if (originalAppSha === undefined) delete process.env.APP_COMMIT_SHA
  else process.env.APP_COMMIT_SHA = originalAppSha
})

describe('version route', () => {
  it('reports the Railway git commit first', () => {
    process.env.RAILWAY_GIT_COMMIT_SHA = 'railway-sha'
    process.env.APP_COMMIT_SHA = 'app-sha'
    expect(versionHandler()).toEqual({ commit: 'railway-sha' })
  })

  it('falls back to APP_COMMIT_SHA', () => {
    delete process.env.RAILWAY_GIT_COMMIT_SHA
    process.env.APP_COMMIT_SHA = 'app-sha'
    expect(versionHandler()).toEqual({ commit: 'app-sha' })
  })

  it('falls back to APP_COMMIT_SHA when the Railway value is empty', () => {
    process.env.RAILWAY_GIT_COMMIT_SHA = ''
    process.env.APP_COMMIT_SHA = 'app-sha'
    expect(versionHandler()).toEqual({ commit: 'app-sha' })
  })

  it('reports null outside a deployed build', () => {
    delete process.env.RAILWAY_GIT_COMMIT_SHA
    delete process.env.APP_COMMIT_SHA
    expect(versionHandler()).toEqual({ commit: null })
  })
})
