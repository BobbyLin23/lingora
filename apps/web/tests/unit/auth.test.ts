import { createApp, defineEventHandler, toWebHandler } from 'h3'
import { afterEach, describe, expect, it } from 'vitest'
import type { AppAuth } from '../../server/auth/app'
import { authorizeOwner } from '../../server/auth/owner'
import { AuthConfigurationError, parseAllowedEmails } from '../../server/auth/config'
import { createRequireOwner } from '../../server/utils/require-owner'
import {
  beginSocialSignIn,
  completeSocialCallback,
  cookieHeader,
  createAuthFixture,
  createAuthOnDatabase,
  getSessionWithCookie,
  installOAuthProviderFetchMock,
  readSetCookies,
  signOutWithCookie,
  TEST_BASE_URL,
  type AuthFixture,
  type MockOAuthProfiles,
} from '../helpers/auth-fixture'

const fixtures: AuthFixture[] = []
const restores: Array<() => void> = []

async function fixture(envOverrides: Record<string, string | undefined> = {}) {
  const created = await createAuthFixture(envOverrides)
  fixtures.push(created)
  return created
}

function mockProviders(profiles: MockOAuthProfiles) {
  const mock = installOAuthProviderFetchMock(profiles)
  restores.push(mock.restore)
  return mock
}

afterEach(async () => {
  for (const restore of restores.splice(0)) restore()
  for (const item of fixtures.splice(0)) await item.close()
})

async function signInWithProvider(
  created: AuthFixture,
  provider: 'github' | 'google',
  profiles: MockOAuthProfiles,
  ip = '203.0.113.10',
) {
  await created.client.query('delete from rate_limit')
  mockProviders(profiles)
  const start = await beginSocialSignIn(created.auth, provider, { ip })
  expect(start.response.status).toBe(200)
  expect(start.state).toBeTruthy()
  expect(start.cookieHeader).toContain('__Secure-lingora.state=')

  const callback = await completeSocialCallback(
    created.auth,
    provider,
    start.state as string,
    start.cookieHeader,
    ip,
  )
  const sessionCookie = readSetCookies(callback).find(
    (cookie) => cookie.name === '__Secure-lingora.session_token',
  )
  return { start, callback, sessionCookie }
}

describe('Better Auth OAuth gate', () => {
  it('completes a GitHub callback for an allowlisted owner, sets secure cookies, and signs out', async () => {
    const created = await fixture()
    const { start, callback, sessionCookie } = await signInWithProvider(created, 'github', {
      github: {
        id: 'github-owner-1',
        email: 'owner@example.com',
        emailVerified: true,
        name: 'Lingora Owner',
      },
    })

    expect(start.payload?.url).toContain('https://github.com/login/oauth/authorize')
    const stateCookie = start.cookies.find((cookie) => cookie.name === '__Secure-lingora.state')
    expect(stateCookie?.attributes.httponly).toBe(true)
    expect(stateCookie?.attributes.secure).toBe(true)
    expect(stateCookie?.attributes.samesite?.toString().toLowerCase()).toBe('lax')

    expect(callback.status).toBe(302)
    expect(callback.headers.get('location')).toBe(`${TEST_BASE_URL}/workspace`)
    expect(sessionCookie).toBeDefined()
    expect(sessionCookie?.attributes.httponly).toBe(true)
    expect(sessionCookie?.attributes.secure).toBe(true)
    expect(sessionCookie?.attributes.samesite?.toString().toLowerCase()).toBe('lax')
    expect(sessionCookie?.attributes.path).toBe('/')
    expect(sessionCookie?.attributes['max-age']).toBe('604800')

    const sessionHeaders = new Headers({
      cookie: cookieHeader(sessionCookie ? [sessionCookie] : []),
    })
    const session = await getSessionWithCookie(created.auth, sessionHeaders.get('cookie') ?? '')
    expect(session.response.status).toBe(200)
    expect(session.payload.user.email).toBe('owner@example.com')
    expect(session.payload.session.userId).toBe(session.payload.user.id)

    const authorized = await authorizeOwner({
      auth: created.auth,
      headers: sessionHeaders,
      allowedEmails: created.config.allowedEmails,
    })
    expect(authorized.ok).toBe(true)

    const counts = await created.client.query<{
      users: number
      accounts: number
      sessions: number
    }>(
      `select
        (select count(*)::int from "user") as users,
        (select count(*)::int from account) as accounts,
        (select count(*)::int from session) as sessions`,
    )
    expect(counts.rows[0]).toEqual({ users: 1, accounts: 1, sessions: 1 })

    const signOut = await signOutWithCookie(created.auth, sessionHeaders.get('cookie') ?? '')
    expect(signOut.status).toBe(200)
    expect(await signOut.json()).toEqual({ success: true })
    const clearedCookie = readSetCookies(signOut).find(
      (cookie) => cookie.name === '__Secure-lingora.session_token',
    )
    expect(clearedCookie?.attributes['max-age']).toBe('0')

    const afterSignOut = await getSessionWithCookie(
      created.auth,
      sessionHeaders.get('cookie') ?? '',
    )
    expect(afterSignOut.payload).toBeNull()
    const unauthorized = await authorizeOwner({
      auth: created.auth,
      headers: sessionHeaders,
      allowedEmails: created.config.allowedEmails,
    })
    expect(unauthorized).toMatchObject({ ok: false, status: 401, code: 'unauthenticated' })

    const remaining = await created.client.query<{ count: number }>(
      'select count(*)::int as count from session',
    )
    expect(remaining.rows[0]?.count).toBe(0)
  })

  it('completes the Google callback and links a second provider to the same owner', async () => {
    const created = await fixture()

    const google = await signInWithProvider(created, 'google', {
      google: {
        id: 'google-owner-1',
        email: 'owner@example.com',
        emailVerified: true,
        name: 'Lingora Owner',
      },
    })
    expect(google.callback.status).toBe(302)
    expect(google.callback.headers.get('location')).toBe(`${TEST_BASE_URL}/workspace`)
    expect(google.sessionCookie).toBeDefined()

    const github = await signInWithProvider(created, 'github', {
      github: {
        id: 'github-owner-2',
        email: 'owner@example.com',
        emailVerified: true,
        name: 'Lingora Owner',
      },
    })
    expect(github.callback.status).toBe(302)
    expect(github.callback.headers.get('location')).toBe(`${TEST_BASE_URL}/workspace`)

    const counts = await created.client.query<{
      users: number
      accounts: number
      sessions: number
    }>(
      `select
        (select count(*)::int from "user") as users,
        (select count(*)::int from account) as accounts,
        (select count(*)::int from session) as sessions`,
    )
    expect(counts.rows[0]).toEqual({ users: 1, accounts: 2, sessions: 2 })

    const providers = await created.client.query<{ provider_id: string }>(
      'select provider_id from account order by provider_id',
    )
    expect(providers.rows.map((row) => row.provider_id)).toEqual(['github', 'google'])
  })

  it('denies identities outside the allowlist for both providers and after allowlist changes', async () => {
    const created = await fixture()

    for (const provider of ['github', 'google'] as const) {
      const profiles: MockOAuthProfiles = {
        [provider]: {
          email: 'outsider@example.com',
          emailVerified: true,
          name: 'Not The Owner',
        },
      }
      const { callback, sessionCookie } = await signInWithProvider(
        created,
        provider,
        profiles,
        provider === 'github' ? '203.0.113.21' : '203.0.113.22',
      )
      expect(callback.status).toBe(302)
      const location = new URL(callback.headers.get('location') ?? '')
      expect(location.pathname).toBe('/api/auth/error')
      expect(location.searchParams.get('error')).toBe('owner_not_allowed')
      expect(sessionCookie).toBeUndefined()
    }

    const unverified = await signInWithProvider(
      created,
      'github',
      {
        github: {
          email: 'owner@example.com',
          emailVerified: false,
          name: 'Unverified Owner',
        },
      },
      '203.0.113.24',
    )
    expect(unverified.callback.status).toBe(302)
    expect(
      new URL(unverified.callback.headers.get('location') ?? '').searchParams.get('error'),
    ).toBe('owner_not_allowed')
    expect(unverified.sessionCookie).toBeUndefined()

    const deniedCounts = await created.client.query<{ users: number; accounts: number }>(
      `select
        (select count(*)::int from "user") as users,
        (select count(*)::int from account) as accounts`,
    )
    expect(deniedCounts.rows[0]).toEqual({ users: 0, accounts: 0 })

    const allowed = await signInWithProvider(
      created,
      'github',
      { github: { email: 'owner@example.com', emailVerified: true } },
      '203.0.113.23',
    )
    const sessionCookie = allowed.sessionCookie
    expect(sessionCookie).toBeDefined()
    const sessionHeader = new Headers({
      cookie: cookieHeader(sessionCookie ? [sessionCookie] : []),
    })

    const forbidden = await authorizeOwner({
      auth: created.auth,
      headers: sessionHeader,
      allowedEmails: parseAllowedEmails('someone-else@example.com'),
    })
    expect(forbidden).toMatchObject({ ok: false, status: 403, code: 'forbidden' })

    await created.client.query('delete from rate_limit')
    const restricted = createAuthOnDatabase(created.db, {
      ALLOWED_EMAILS: 'someone-else@example.com',
    })
    mockProviders({ github: { email: 'owner@example.com', emailVerified: true } })
    const restrictedStart = await beginSocialSignIn(restricted.auth, 'github', {
      ip: '203.0.113.25',
    })
    expect(restrictedStart.state).toBeTruthy()
    const restrictedCallback = await completeSocialCallback(
      restricted.auth,
      'github',
      restrictedStart.state as string,
      restrictedStart.cookieHeader,
      '203.0.113.25',
    )
    expect(restrictedCallback.status).toBe(302)
    expect(
      new URL(restrictedCallback.headers.get('location') ?? '').searchParams.get('error'),
    ).toBe('owner_not_allowed')
    expect(
      readSetCookies(restrictedCallback).find(
        (cookie) => cookie.name === '__Secure-lingora.session_token',
      ),
    ).toBeUndefined()
    const sessionCount = await created.client.query<{ count: number }>(
      'select count(*)::int as count from session',
    )
    expect(sessionCount.rows[0]?.count).toBe(1)
  })

  it('rejects expired sessions and removes them from access', async () => {
    const created = await fixture()
    const { sessionCookie } = await signInWithProvider(
      created,
      'github',
      { github: { email: 'owner@example.com', emailVerified: true } },
      '203.0.113.31',
    )
    expect(sessionCookie).toBeDefined()
    const sessionHeader = new Headers({
      cookie: cookieHeader(sessionCookie ? [sessionCookie] : []),
    })

    await created.client.query(`update "session" set expires_at = now() - interval '1 minute'`)

    const expired = await getSessionWithCookie(created.auth, sessionHeader.get('cookie') ?? '')
    expect(expired.response.status).toBe(200)
    expect(expired.payload).toBeNull()

    const unauthorized = await authorizeOwner({
      auth: created.auth,
      headers: sessionHeader,
      allowedEmails: created.config.allowedEmails,
    })
    expect(unauthorized).toMatchObject({ ok: false, status: 401, code: 'unauthenticated' })

    const remaining = await created.client.query<{ count: number }>(
      'select count(*)::int as count from session',
    )
    expect(remaining.rows[0]?.count).toBe(0)
  })

  it('rejects past session expiry independently of the auth library filter', async () => {
    const now = Date.parse('2026-12-28T00:00:00.000Z')
    const allowedEmails = parseAllowedEmails('owner@example.com')
    const sessionPayload = (expiresAt: Date) => ({
      user: {
        id: 'owner-1',
        email: 'owner@example.com',
        emailVerified: true,
        name: 'Lingora Owner',
        image: null,
        createdAt: new Date(now),
        updatedAt: new Date(now),
      },
      session: {
        id: 'session-1',
        userId: 'owner-1',
        token: 'session-token',
        expiresAt,
        createdAt: new Date(now),
        updatedAt: new Date(now),
        ipAddress: null,
        userAgent: null,
      },
    })
    const authWithExpiry = (expiresAt: Date) =>
      ({
        api: {
          getSession: async () => sessionPayload(expiresAt),
        },
      }) as unknown as AppAuth

    const expired = await authorizeOwner({
      auth: authWithExpiry(new Date(now - 1_000)),
      headers: new Headers(),
      allowedEmails,
      now: () => now,
    })
    expect(expired).toMatchObject({ ok: false, status: 401, code: 'unauthenticated' })

    const active = await authorizeOwner({
      auth: authWithExpiry(new Date(now + 60_000)),
      headers: new Headers(),
      allowedEmails,
      now: () => now,
    })
    expect(active).toMatchObject({ ok: true, session: { user: { email: 'owner@example.com' } } })
  })

  it('rate limits sign-in requests through the database', async () => {
    const created = await fixture()
    mockProviders({ github: { email: 'owner@example.com', emailVerified: true } })

    const statuses: number[] = []
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await beginSocialSignIn(created.auth, 'github', {
        ip: '203.0.113.40',
      })
      statuses.push(response.response.status)
    }

    expect(statuses).toEqual([200, 200, 200, 429])
    const rateLimitRows = await created.client.query<{ count: number }>(
      'select count(*)::int as count from rate_limit',
    )
    expect(rateLimitRows.rows[0]?.count).toBeGreaterThan(0)
  })

  it('enforces owner checks through requireOwner with 401, 403, and 503 responses', async () => {
    const created = await fixture()
    const { sessionCookie } = await signInWithProvider(
      created,
      'github',
      { github: { email: 'owner@example.com', emailVerified: true } },
      '203.0.113.50',
    )
    const activeCookie = cookieHeader(sessionCookie ? [sessionCookie] : [])

    let runtime = {
      auth: created.auth,
      config: created.config,
    }
    const requireOwner = createRequireOwner(() => runtime)
    const app = createApp().use(
      '/protected',
      defineEventHandler(async (event) => {
        const session = await requireOwner(event)
        return { email: session.user.email }
      }),
    )
    const handler = toWebHandler(app)

    const anonymous = await handler(new Request('http://localhost/protected'))
    expect(anonymous.status).toBe(401)

    const allowed = await handler(
      new Request('http://localhost/protected', { headers: { cookie: activeCookie } }),
    )
    expect(allowed.status).toBe(200)
    expect(await allowed.json()).toEqual({ email: 'owner@example.com' })

    runtime = {
      auth: created.auth,
      config: { ...created.config, allowedEmails: new Set(['someone-else@example.com']) },
    }
    const forbidden = await handler(
      new Request('http://localhost/protected', { headers: { cookie: activeCookie } }),
    )
    expect(forbidden.status).toBe(403)

    const misconfigured = createRequireOwner(() => {
      throw new AuthConfigurationError('missing config')
    })
    const misconfiguredApp = createApp().use(
      '/protected',
      defineEventHandler(async (event) => {
        await misconfigured(event)
        return { ok: true }
      }),
    )
    const misconfiguredHandler = toWebHandler(misconfiguredApp)
    const unavailable = await misconfiguredHandler(new Request('http://localhost/protected'))
    expect(unavailable.status).toBe(503)
  })
})
