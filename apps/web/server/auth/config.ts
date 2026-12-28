export const AUTH_BASE_PATH = '/api/auth'
export const AUTH_COOKIE_PREFIX = 'lingora'

export const OWNER_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7
export const OWNER_SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24
export const OWNER_SESSION_FRESH_AGE_SECONDS = 60 * 60 * 24

export const AUTH_RATE_LIMIT_WINDOW_SECONDS = 60
export const AUTH_RATE_LIMIT_MAX_REQUESTS = 100
export const MIN_BETTER_AUTH_SECRET_LENGTH = 32

export class AuthConfigurationError extends Error {
  override readonly name = 'AuthConfigurationError'
}

export interface AuthConfig {
  baseURL: string
  secret: string
  databaseUrl: string
  githubClientId: string
  githubClientSecret: string
  googleClientId: string
  googleClientSecret: string
  allowedEmails: ReadonlySet<string>
  trustedProxies: string[]
}

type AuthEnvironment = Record<string, string | undefined>

function requireEnv(env: AuthEnvironment, name: string): string {
  const value = env[name]?.trim()
  if (!value) {
    throw new AuthConfigurationError(`Missing server configuration: ${name}`)
  }
  return value
}

function parseBaseURL(raw: string): string {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new AuthConfigurationError('BETTER_AUTH_URL must be a valid URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new AuthConfigurationError('BETTER_AUTH_URL must use http or https')
  }
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new AuthConfigurationError('BETTER_AUTH_URL must be an origin without a path or query')
  }
  return url.origin
}

const EMAIL_PATTERN = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/

export function parseAllowedEmails(raw: string | undefined): ReadonlySet<string> {
  const allowed = new Set<string>()
  if (!raw) return allowed
  for (const entry of raw.split(',')) {
    const email = entry.trim().toLowerCase()
    if (!email) continue
    if (!EMAIL_PATTERN.test(email)) {
      throw new AuthConfigurationError(
        'ALLOWED_EMAILS must contain comma-separated email addresses',
      )
    }
    allowed.add(email)
  }
  return allowed
}

export function isAllowedEmail(email: unknown, allowedEmails: ReadonlySet<string>): boolean {
  if (typeof email !== 'string') return false
  const normalized = email.trim().toLowerCase()
  return normalized.length > 0 && allowedEmails.has(normalized)
}

function parseTrustedProxies(raw: string | undefined): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export function createAuthConfig(env: AuthEnvironment = process.env): AuthConfig {
  const baseURL = parseBaseURL(requireEnv(env, 'BETTER_AUTH_URL'))
  const secret = requireEnv(env, 'BETTER_AUTH_SECRET')
  if (secret.length < MIN_BETTER_AUTH_SECRET_LENGTH) {
    throw new AuthConfigurationError('BETTER_AUTH_SECRET must be at least 32 characters')
  }
  const databaseUrl = requireEnv(env, 'DATABASE_URL')
  if (!/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
    throw new AuthConfigurationError('DATABASE_URL must be a PostgreSQL connection URL')
  }

  return {
    baseURL,
    secret,
    databaseUrl,
    githubClientId: requireEnv(env, 'GITHUB_CLIENT_ID'),
    githubClientSecret: requireEnv(env, 'GITHUB_CLIENT_SECRET'),
    googleClientId: requireEnv(env, 'GOOGLE_CLIENT_ID'),
    googleClientSecret: requireEnv(env, 'GOOGLE_CLIENT_SECRET'),
    allowedEmails: parseAllowedEmails(env.ALLOWED_EMAILS),
    trustedProxies: parseTrustedProxies(env.AUTH_TRUSTED_PROXIES),
  }
}
