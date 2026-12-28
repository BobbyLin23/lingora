import { authSchema, type QueryableDatabase } from '@lingora/db'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import {
  AUTH_BASE_PATH,
  AUTH_COOKIE_PREFIX,
  AUTH_RATE_LIMIT_MAX_REQUESTS,
  AUTH_RATE_LIMIT_WINDOW_SECONDS,
  isAllowedEmail,
  OWNER_SESSION_FRESH_AGE_SECONDS,
  OWNER_SESSION_MAX_AGE_SECONDS,
  OWNER_SESSION_UPDATE_AGE_SECONDS,
  type AuthConfig,
} from './config'

export interface CreateAppAuthInput {
  db: QueryableDatabase
  config: AuthConfig
}

export function createAppAuth({ db, config }: CreateAppAuthInput) {
  const secureCookies = config.baseURL.startsWith('https://')

  const auth = betterAuth({
    appName: 'Lingora',
    baseURL: config.baseURL,
    basePath: AUTH_BASE_PATH,
    secret: config.secret,
    telemetry: { enabled: false },
    database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
    socialProviders: {
      github: {
        clientId: config.githubClientId,
        clientSecret: config.githubClientSecret,
        requireEmailVerification: true,
      },
      google: {
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
        requireEmailVerification: true,
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['github', 'google'],
      },
    },
    user: {
      validateUserInfo: ({ user }) => {
        if (user.emailVerified !== true || !isAllowedEmail(user.email, config.allowedEmails)) {
          return {
            error: 'owner_not_allowed',
            errorDescription: 'This account is not allowed to sign in.',
          }
        }
        return undefined
      },
    },
    session: {
      expiresIn: OWNER_SESSION_MAX_AGE_SECONDS,
      updateAge: OWNER_SESSION_UPDATE_AGE_SECONDS,
      freshAge: OWNER_SESSION_FRESH_AGE_SECONDS,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: true,
      window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
      max: AUTH_RATE_LIMIT_MAX_REQUESTS,
      storage: 'database',
    },
    advanced: {
      cookiePrefix: AUTH_COOKIE_PREFIX,
      useSecureCookies: secureCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: secureCookies,
      },
    },
  })

  return { auth, config }
}

export type AppAuth = ReturnType<typeof createAppAuth>['auth']
