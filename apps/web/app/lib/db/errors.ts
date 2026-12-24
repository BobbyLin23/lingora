export type LocalStorageErrorCode =
  | 'unavailable'
  | 'quota_exceeded'
  | 'validation'
  | 'not_found'
  | 'conflict'
  | 'version_mismatch'
  | 'transaction_failed'
  | 'unknown'

export class LocalStorageError extends Error {
  readonly code: LocalStorageErrorCode
  override readonly cause?: unknown

  constructor(code: LocalStorageErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'LocalStorageError'
    this.code = code
    this.cause = cause
  }
}

export class LocalStorageUnavailableError extends LocalStorageError {
  constructor(
    message = 'Local storage is unavailable in this browser. Your existing data was not changed.',
    cause?: unknown,
  ) {
    super('unavailable', message, cause)
    this.name = 'LocalStorageUnavailableError'
  }
}

export class LocalStorageQuotaError extends LocalStorageError {
  constructor(
    message = 'Local storage is full. Nothing was saved and your existing data was not changed.',
    cause?: unknown,
  ) {
    super('quota_exceeded', message, cause)
    this.name = 'LocalStorageQuotaError'
  }
}

export class LocalStorageValidationError extends LocalStorageError {
  constructor(message: string, cause?: unknown) {
    super('validation', message, cause)
    this.name = 'LocalStorageValidationError'
  }
}

export class LocalStorageNotFoundError extends LocalStorageError {
  constructor(message: string, cause?: unknown) {
    super('not_found', message, cause)
    this.name = 'LocalStorageNotFoundError'
  }
}

export class LocalStorageConflictError extends LocalStorageError {
  constructor(message: string, cause?: unknown) {
    super('conflict', message, cause)
    this.name = 'LocalStorageConflictError'
  }
}

export class LocalStorageVersionError extends LocalStorageError {
  constructor(
    message = 'This browser holds a newer local database version. Reload the app before changing local data.',
    cause?: unknown,
  ) {
    super('version_mismatch', message, cause)
    this.name = 'LocalStorageVersionError'
  }
}

interface ErrorLike {
  name?: unknown
  message?: unknown
  code?: unknown
  inner?: unknown
  cause?: unknown
  failures?: unknown
}

function isErrorLike(value: unknown): value is ErrorLike {
  return typeof value === 'object' && value !== null
}

function failureList(error: unknown): unknown[] {
  if (!isErrorLike(error) || !Array.isArray(error.failures)) return []
  return error.failures
}

export function isQuotaExceededError(error: unknown): boolean {
  if (!isErrorLike(error)) return false
  const name = typeof error.name === 'string' ? error.name : ''
  const code = typeof error.code === 'number' ? error.code : undefined
  if (name === 'QuotaExceededError' || code === 22 || code === 1014) return true
  if (typeof error.message === 'string' && /quota/i.test(error.message)) return true
  if (isQuotaExceededError(error.inner) || isQuotaExceededError(error.cause)) return true
  return failureList(error).some((failure) => isQuotaExceededError(failure))
}

function errorName(error: unknown): string {
  if (!isErrorLike(error)) return ''
  if (typeof error.name === 'string') return error.name
  return errorName(error.inner) || errorName(error.cause)
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (isErrorLike(error) && typeof error.message === 'string') return error.message
  return ''
}

export function mapLocalStorageError(error: unknown): LocalStorageError {
  if (error instanceof LocalStorageError) return error

  if (isQuotaExceededError(error)) {
    return new LocalStorageQuotaError(undefined, error)
  }

  const name = errorName(error)
  if (name === 'VersionError') {
    return new LocalStorageVersionError(undefined, error)
  }
  if (name === 'NotFoundError') {
    return new LocalStorageNotFoundError(
      errorMessage(error) || 'The requested local record was not found.',
      error,
    )
  }
  if (name === 'ConstraintError') {
    return new LocalStorageConflictError(
      'The local record conflicts with an existing unique record.',
      error,
    )
  }
  if (
    name === 'DataError' ||
    name === 'DataCloneError' ||
    name === 'InvalidStateError' ||
    name === 'TypeError'
  ) {
    return new LocalStorageValidationError(
      errorMessage(error) || 'The local data is not valid.',
      error,
    )
  }

  for (const failure of failureList(error)) {
    const failureName = errorName(failure)
    if (failureName === 'ConstraintError') {
      return new LocalStorageConflictError(
        'The local record conflicts with an existing unique record.',
        error,
      )
    }
    if (failureName === 'NotFoundError') {
      return new LocalStorageNotFoundError('The requested local record was not found.', error)
    }
    if (
      failureName === 'DataError' ||
      failureName === 'DataCloneError' ||
      failureName === 'InvalidStateError' ||
      failureName === 'TypeError'
    ) {
      return new LocalStorageValidationError(
        errorMessage(failure) || 'The local data is not valid.',
        error,
      )
    }
  }

  const message = errorMessage(error)
  return new LocalStorageError(
    'transaction_failed',
    message
      ? `Local storage transaction failed and was rolled back. ${message}`
      : 'Local storage transaction failed and was rolled back.',
    error,
  )
}

export async function runStorageOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    throw mapLocalStorageError(error)
  }
}
