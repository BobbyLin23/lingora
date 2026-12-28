import { describe, expect, it } from 'vitest'
import {
  AuthConfigurationError,
  createAuthConfig,
  isAllowedEmail,
  parseAllowedEmails,
} from '../../server/auth/config'

const VALID_ENV = {
  BETTER_AUTH_URL: 'https://lingora.bobbylin.top/',
  BETTER_AUTH_SECRET: 'test-secret-0123456789-abcdefghijklmnopqrstuvwxyz',
  DATABASE_URL: 'postgres://placeholder:placeholder@db.invalid/lingora',
  GITHUB_CLIENT_ID: 'github-client-id',
  GITHUB_CLIENT_SECRET: 'github-client-secret',
  GOOGLE_CLIENT_ID: 'google-client-id',
  GOOGLE_CLIENT_SECRET: 'google-client-secret',
  ALLOWED_EMAILS: ' Owner@Example.com, editor@example.com ',
}

describe('auth configuration', () => {
  it('normalizes the origin and allowlisted emails', () => {
    const config = createAuthConfig(VALID_ENV)

    expect(config.baseURL).toBe('https://lingora.bobbylin.top')
    expect([...config.allowedEmails]).toEqual(['owner@example.com', 'editor@example.com'])
    expect(isAllowedEmail('OWNER@example.com', config.allowedEmails)).toBe(true)
    expect(isAllowedEmail('stranger@example.com', config.allowedEmails)).toBe(false)
  })

  it('defaults to an empty allowlist when ALLOWED_EMAILS is missing or blank', () => {
    expect(parseAllowedEmails(undefined).size).toBe(0)
    expect(parseAllowedEmails(' , ').size).toBe(0)
    expect(isAllowedEmail('owner@example.com', parseAllowedEmails(''))).toBe(false)
    expect(isAllowedEmail(undefined, parseAllowedEmails('owner@example.com'))).toBe(false)
  })

  it('parses optional trusted proxy entries without trusting them by default', () => {
    expect(createAuthConfig(VALID_ENV).trustedProxies).toEqual([])
    expect(
      createAuthConfig({ ...VALID_ENV, AUTH_TRUSTED_PROXIES: ' 10.0.0.0/8 , 192.168.1.1 ' })
        .trustedProxies,
    ).toEqual(['10.0.0.0/8', '192.168.1.1'])
  })

  it('rejects invalid URLs, weak secrets and malformed allowlist entries', () => {
    expect(() => createAuthConfig({ ...VALID_ENV, BETTER_AUTH_URL: 'not-a-url' })).toThrow(
      AuthConfigurationError,
    )
    expect(() =>
      createAuthConfig({ ...VALID_ENV, BETTER_AUTH_URL: 'https://example.com/path' }),
    ).toThrow(AuthConfigurationError)
    expect(() => createAuthConfig({ ...VALID_ENV, BETTER_AUTH_SECRET: 'short-secret' })).toThrow(
      AuthConfigurationError,
    )
    expect(() => createAuthConfig({ ...VALID_ENV, ALLOWED_EMAILS: 'not-an-email' })).toThrow(
      AuthConfigurationError,
    )
    expect(() => createAuthConfig({ ...VALID_ENV, GITHUB_CLIENT_SECRET: '' })).toThrow(
      AuthConfigurationError,
    )
    expect(() => createAuthConfig({ ...VALID_ENV, GOOGLE_CLIENT_ID: '   ' })).toThrow(
      AuthConfigurationError,
    )
    expect(() => createAuthConfig({ ...VALID_ENV, DATABASE_URL: '' })).toThrow(
      AuthConfigurationError,
    )
    expect(() =>
      createAuthConfig({ ...VALID_ENV, DATABASE_URL: 'mysql://db.invalid/lingora' }),
    ).toThrow(AuthConfigurationError)
  })
})
