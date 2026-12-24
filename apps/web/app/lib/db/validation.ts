import { LocalStorageValidationError } from './errors'
import type { IsoTimestamp, ReadingPosition, SourceAnchor } from './types'

export function assertNonEmptyString(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new LocalStorageValidationError(`${field} is required.`)
  }
}

export function assertString(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string') {
    throw new LocalStorageValidationError(`${field} must be text.`)
  }
}

export function assertBoolean(value: unknown, field: string): asserts value is boolean {
  if (typeof value !== 'boolean') {
    throw new LocalStorageValidationError(`${field} must be true or false.`)
  }
}

export function assertFiniteInteger(
  value: unknown,
  field: string,
  options: { min?: number } = {},
): asserts value is number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new LocalStorageValidationError(`${field} must be a whole number.`)
  }
  if (options.min !== undefined && value < options.min) {
    throw new LocalStorageValidationError(`${field} must be at least ${options.min}.`)
  }
}

export function assertOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): asserts value is T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new LocalStorageValidationError(`${field} must be one of: ${allowed.join(', ')}.`)
  }
}

export function normalizeIsoTimestamp(value: unknown, field: string): IsoTimestamp {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new LocalStorageValidationError(`${field} must be an ISO-8601 timestamp.`)
  }
  const parsed = Date.parse(value)
  if (!Number.isFinite(parsed)) {
    throw new LocalStorageValidationError(`${field} must be an ISO-8601 timestamp.`)
  }
  return new Date(parsed).toISOString()
}

export function assertStringList(value: unknown, field: string): asserts value is string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    throw new LocalStorageValidationError(`${field} must be a list of text values.`)
  }
}

export function assertOptionalStringOrNull(
  value: unknown,
  field: string,
): asserts value is string | null | undefined {
  if (value !== undefined && value !== null && typeof value !== 'string') {
    throw new LocalStorageValidationError(`${field} must be text or empty.`)
  }
}

export function normalizeReadingPosition(
  value: Omit<ReadingPosition, 'updatedAt'> & { updatedAt?: IsoTimestamp },
  fallbackUpdatedAt: IsoTimestamp,
): ReadingPosition {
  assertFiniteInteger(value.blockIndex, 'readingPosition.blockIndex', { min: 0 })
  assertFiniteInteger(value.charOffset, 'readingPosition.charOffset', { min: 0 })
  if (value.progress !== undefined) {
    if (
      typeof value.progress !== 'number' ||
      !Number.isFinite(value.progress) ||
      value.progress < 0 ||
      value.progress > 1
    ) {
      throw new LocalStorageValidationError('readingPosition.progress must be between 0 and 1.')
    }
  }
  const updatedAt = value.updatedAt
    ? normalizeIsoTimestamp(value.updatedAt, 'readingPosition.updatedAt')
    : fallbackUpdatedAt
  return {
    blockIndex: value.blockIndex,
    charOffset: value.charOffset,
    ...(value.progress !== undefined ? { progress: value.progress } : {}),
    updatedAt,
  }
}

export function normalizeSourceAnchor(value: SourceAnchor): SourceAnchor {
  if (typeof value !== 'object' || value === null) {
    throw new LocalStorageValidationError('anchor is required.')
  }
  assertFiniteInteger(value.blockIndex, 'anchor.blockIndex', { min: 0 })
  assertFiniteInteger(value.charOffset, 'anchor.charOffset', { min: 0 })
  assertFiniteInteger(value.length, 'anchor.length', { min: 0 })
  assertString(value.quote, 'anchor.quote')
  return {
    blockIndex: value.blockIndex,
    charOffset: value.charOffset,
    length: value.length,
    quote: value.quote,
  }
}
