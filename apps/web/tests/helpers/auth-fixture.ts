import { vi } from 'vitest'
import { createMigratedTestDatabase } from '../../../../packages/db/tests/helpers/database'
import { createAppAuth, type AppAuth } from '../../server/auth/app'
import { createAuthConfig, type AuthConfig } from '../../server/auth/config'

export const TEST_BASE_URL = 'https://lingora.test'

const DEFAULT_AUTH_ENV: Record<string, string> = {
  BETTER_AUTH_URL: TEST_BASE_URL,
  BETTER_AUTH_SECRET: 'test-secret-0123456789-abcdefghijklmnopqrstuvwxyz',
  DATABASE_URL: 'postgres://placeholder:placeholder@db.invalid/lingora',
  GITHUB_CLIENT_ID: 'github-client-id',
  GITHUB_CLIENT_SECRET: 'github-client-secret',
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret',
  ALLOWED_EMAILS: 'Owner@Example.com, second@example.com',
}

type TestDatabase = Awaited<ReturnType<typeof createMigratedTestDatabase>>

export interface AuthFixture {
  auth: AppAuth
  config: AuthConfig
  client: TestDatabase['client']
  db: TestDatabase['db']
  close: () => Promise<void>
}

export function createAuthOnDatabase(
  db: TestDatabase['db'],
  envOverrides: Record<string, string | undefined> = {},
) {
  const config = createAuthConfig({ ...DEFAULT_AUTH_ENV, ...envOverrides })
  return createAppAuth({ db, config })
}

export async function createAuthFixture(
  envOverrides: Record<string, string | undefined> = {},
): Promise<AuthFixture> {
  const { client, db } = await createMigratedTestDatabase()
  const { auth, config } = createAuthOnDatabase(db, envOverrides)
  return {
    auth,
    config,
    client,
    db,
    close: () => client.close(),
  }
}

export interface MockOAuthProfile {
  id?: string
  email: string
  emailVerified?: boolean
  name?: string
}

export interface MockOAuthProfiles {
  github?: MockOAuthProfile
  google?: MockOAuthProfile
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

function googleIdToken(profile: MockOAuthProfile, clientId: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'test' })).toString(
    'base64url',
  )
  const now = Math.floor(Date.now() / 1000)
  const payload = Buffer.from(
    JSON.stringify({
      iss: 'https://accounts.google.com',
      aud: clientId,
      sub: profile.id ?? 'google-owner-1',
      email: profile.email,
      email_verified: profile.emailVerified ?? true,
      name: profile.name ?? 'Lingora Owner',
      picture: 'https://example.invalid/avatar.png',
      iat: now,
      exp: now + 3600,
    }),
  ).toString('base64url')
  return `${header}.${payload}.signature`
}

export function installOAuthProviderFetchMock(profiles: MockOAuthProfiles) {
  const originalFetch = globalThis.fetch
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url

    if (url === 'https://github.com/login/oauth/access_token') {
      if (!profiles.github) throw new Error('Unexpected GitHub token request')
      return jsonResponse({
        access_token: 'github-access-token',
        token_type: 'bearer',
        scope: 'read:user,user:email',
      })
    }

    if (url === 'https://api.github.com/user') {
      if (!profiles.github) throw new Error('Unexpected GitHub profile request')
      return jsonResponse({
        id: profiles.github.id ?? 'github-owner-1',
        login: 'lingora-owner',
        name: profiles.github.name ?? 'Lingora Owner',
        avatar_url: 'https://example.invalid/avatar.png',
        email: null,
      })
    }

    if (url === 'https://api.github.com/user/emails') {
      if (!profiles.github) throw new Error('Unexpected GitHub emails request')
      return jsonResponse([
        {
          email: profiles.github.email,
          primary: true,
          verified: profiles.github.emailVerified ?? true,
        },
      ])
    }

    if (url === 'https://oauth2.googleapis.com/token') {
      if (!profiles.google) throw new Error('Unexpected Google token request')
      return jsonResponse({
        access_token: 'google-access-token',
        token_type: 'Bearer',
        expires_in: 3600,
        id_token: googleIdToken(profiles.google, 'google-client-id'),
      })
    }

    throw new Error(`Unexpected outbound fetch in auth tests: ${url}`)
  })

  globalThis.fetch = fetchMock as unknown as typeof fetch

  return {
    fetchMock,
    restore: () => {
      globalThis.fetch = originalFetch
    },
  }
}

export interface ParsedSetCookie {
  name: string
  value: string
  attributes: Record<string, string | true>
}

export function parseSetCookieHeader(header: string): ParsedSetCookie {
  const [pair = '', ...rest] = header.split(';').map((part) => part.trim())
  const separator = pair.indexOf('=')
  const name = pair.slice(0, separator)
  const value = pair.slice(separator + 1)
  const attributes: Record<string, string | true> = {}
  for (const part of rest) {
    const index = part.indexOf('=')
    if (index === -1) attributes[part.toLowerCase()] = true
    else attributes[part.slice(0, index).toLowerCase()] = part.slice(index + 1)
  }
  return { name, value, attributes }
}

export function readSetCookies(response: Response): ParsedSetCookie[] {
  return response.headers.getSetCookie().map(parseSetCookieHeader)
}

export function cookieHeader(cookies: ParsedSetCookie[]): string {
  return cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ')
}

export type OAuthProvider = 'github' | 'google'

export async function beginSocialSignIn(
  auth: AppAuth,
  provider: OAuthProvider,
  options: { ip?: string; callbackURL?: string } = {},
) {
  const response = await auth.handler(
    new Request(`${TEST_BASE_URL}/api/auth/sign-in/social`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: TEST_BASE_URL,
        'x-forwarded-for': options.ip ?? '203.0.113.10',
      },
      body: JSON.stringify({
        provider,
        callbackURL: options.callbackURL ?? `${TEST_BASE_URL}/workspace`,
      }),
    }),
  )

  const payload = (await response.json().catch(() => null)) as { url?: string } | null
  const state = payload?.url ? new URL(payload.url).searchParams.get('state') : null
  const cookies = readSetCookies(response)

  return {
    response,
    payload,
    state,
    cookies,
    cookieHeader: cookieHeader(cookies),
  }
}

export async function completeSocialCallback(
  auth: AppAuth,
  provider: OAuthProvider,
  state: string,
  cookiesHeader: string,
  ip = '203.0.113.10',
): Promise<Response> {
  return auth.handler(
    new Request(
      `${TEST_BASE_URL}/api/auth/callback/${provider}?code=fixture-code&state=${encodeURIComponent(state)}`,
      {
        method: 'GET',
        headers: {
          cookie: cookiesHeader,
          origin: TEST_BASE_URL,
          'x-forwarded-for': ip,
        },
      },
    ),
  )
}

export async function getSessionWithCookie(auth: AppAuth, cookiesHeader: string) {
  const response = await auth.handler(
    new Request(`${TEST_BASE_URL}/api/auth/get-session`, {
      method: 'GET',
      headers: { cookie: cookiesHeader, origin: TEST_BASE_URL },
    }),
  )
  const payload = await response.json()
  return { response, payload }
}

export async function signOutWithCookie(auth: AppAuth, cookiesHeader: string): Promise<Response> {
  return auth.handler(
    new Request(`${TEST_BASE_URL}/api/auth/sign-out`, {
      method: 'POST',
      headers: {
        cookie: cookiesHeader,
        origin: TEST_BASE_URL,
        'content-type': 'application/json',
      },
      body: '{}',
    }),
  )
}
