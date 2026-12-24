import { ScheduleInputError } from './errors'

export type UtcInstant = string

export interface Clock {
  now(): Date
}

const ISO_INSTANT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

const dayFormatters = new Map<string, Intl.DateTimeFormat>()

export function parseInstant(instant: UtcInstant): number {
  if (typeof instant !== 'string' || !ISO_INSTANT_PATTERN.test(instant)) {
    throw new ScheduleInputError(`Invalid UTC instant with explicit offset: ${String(instant)}`)
  }

  const milliseconds = Date.parse(instant)
  if (Number.isNaN(milliseconds)) {
    throw new ScheduleInputError(`Invalid UTC instant: ${instant}`)
  }

  return milliseconds
}

export function normalizeInstant(instant: UtcInstant): UtcInstant {
  return new Date(parseInstant(instant)).toISOString()
}

export function toUtcInstant(value: Date | UtcInstant): UtcInstant {
  if (value instanceof Date) {
    const milliseconds = value.getTime()
    if (Number.isNaN(milliseconds)) {
      throw new ScheduleInputError('Invalid Date value')
    }
    return new Date(milliseconds).toISOString()
  }

  return normalizeInstant(value)
}

export function compareInstants(a: UtcInstant, b: UtcInstant): number {
  const difference = parseInstant(a) - parseInstant(b)
  return difference < 0 ? -1 : difference > 0 ? 1 : 0
}

export function addMilliseconds(instant: UtcInstant, milliseconds: number): UtcInstant {
  if (!Number.isFinite(milliseconds)) {
    throw new ScheduleInputError('Duration must be a finite number')
  }

  return new Date(parseInstant(instant) + milliseconds).toISOString()
}

export function addHours(instant: UtcInstant, hours: number): UtcInstant {
  return addMilliseconds(instant, hours * 3_600_000)
}

export function addDays(instant: UtcInstant, days: number): UtcInstant {
  return addMilliseconds(instant, days * 86_400_000)
}

export function createFixedClock(instant: UtcInstant): Clock {
  const milliseconds = parseInstant(instant)

  return {
    now: () => new Date(milliseconds),
  }
}

export function createSystemClock(): Clock {
  return {
    now: () => new Date(),
  }
}

export function instantFromClock(clock: Clock): UtcInstant {
  return toUtcInstant(clock.now())
}

export function localDayKey(instant: UtcInstant, timeZone: string): string {
  if (typeof timeZone !== 'string' || timeZone.trim().length === 0) {
    throw new ScheduleInputError('An IANA time zone is required')
  }

  const milliseconds = parseInstant(instant)
  let formatter = dayFormatters.get(timeZone)

  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        calendar: 'gregory',
        numberingSystem: 'latn',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
    } catch {
      throw new ScheduleInputError(`Invalid IANA time zone: ${timeZone}`)
    }
    dayFormatters.set(timeZone, formatter)
  }

  let year = ''
  let month = ''
  let day = ''

  for (const part of formatter.formatToParts(new Date(milliseconds))) {
    if (part.type === 'year') year = part.value
    if (part.type === 'month') month = part.value
    if (part.type === 'day') day = part.value
  }

  if (!year || !month || !day) {
    throw new ScheduleInputError(`Could not derive local date for ${instant} in ${timeZone}`)
  }

  return `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

export function isSameLocalDay(a: UtcInstant, b: UtcInstant, timeZone: string): boolean {
  return localDayKey(a, timeZone) === localDayKey(b, timeZone)
}
