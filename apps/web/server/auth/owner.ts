import type { AppAuth } from './app'
import { isAllowedEmail } from './config'

type OwnerSessionPayload = NonNullable<Awaited<ReturnType<AppAuth['api']['getSession']>>>

export interface OwnerAuthorizationSuccess {
  ok: true
  session: OwnerSessionPayload
}

export interface OwnerAuthorizationFailure {
  ok: false
  status: 401 | 403 | 503
  code: 'unauthenticated' | 'forbidden' | 'unavailable'
  message: string
}

export type OwnerAuthorizationResult = OwnerAuthorizationSuccess | OwnerAuthorizationFailure

export interface AuthorizeOwnerInput {
  auth: Pick<AppAuth, 'api'>
  headers: Headers
  allowedEmails: ReadonlySet<string>
  now?: () => number
}

export async function authorizeOwner({
  auth,
  headers,
  allowedEmails,
  now = Date.now,
}: AuthorizeOwnerInput): Promise<OwnerAuthorizationResult> {
  let session: OwnerSessionPayload | null
  try {
    session = await auth.api.getSession({ headers })
  } catch {
    return {
      ok: false,
      status: 503,
      code: 'unavailable',
      message: 'Authentication is unavailable.',
    }
  }

  if (!session) {
    return {
      ok: false,
      status: 401,
      code: 'unauthenticated',
      message: 'Sign in required.',
    }
  }

  const expiresAt =
    session.session.expiresAt instanceof Date
      ? session.session.expiresAt.getTime()
      : Date.parse(String(session.session.expiresAt))
  if (!Number.isFinite(expiresAt) || expiresAt <= now()) {
    return {
      ok: false,
      status: 401,
      code: 'unauthenticated',
      message: 'Sign in required.',
    }
  }

  if (!isAllowedEmail(session.user.email, allowedEmails)) {
    return {
      ok: false,
      status: 403,
      code: 'forbidden',
      message: 'This account is not allowed.',
    }
  }

  return { ok: true, session }
}
