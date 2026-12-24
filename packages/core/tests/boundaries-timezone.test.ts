import { describe, expect, it } from 'vitest'

import {
  ScheduleInputError,
  createInitialReviewItem,
  firstEligibleAt,
  getReviewStatus,
  isEligibleForReview,
  localDayKey,
  recordSkip,
  replayReviewSchedule,
  type ReviewHistoryEvent,
} from '../src/index'

const T0 = '2026-12-24T02:00:00.000Z' // Day 0, 10:00 Asia/Shanghai
const HOUR = 3_600_000

function t(hours: number): string {
  return new Date(Date.parse(T0) + hours * HOUR).toISOString()
}

describe('24-hour minimum delay boundary', () => {
  it('becomes eligible exactly 24 elapsed hours after save, not 1 ms earlier', () => {
    const savedAt = '2026-03-07T12:00:00.000Z'
    const eligibleAt = '2026-03-08T12:00:00.000Z'

    expect(firstEligibleAt({ savedAt })).toBe(eligibleAt)
    expect(isEligibleForReview({ savedAt, now: '2026-03-08T11:59:59.999Z' })).toBe(false)
    expect(isEligibleForReview({ savedAt, now: eligibleAt })).toBe(true)
    expect(isEligibleForReview({ savedAt, now: '2026-03-08T12:00:00.001Z' })).toBe(true)
  })

  it('keeps 24 hours as elapsed UTC time across a DST change', () => {
    const savedAt = '2026-03-07T12:00:00.000Z' // 07:00 America/New_York (EST)
    const eligibleAt = firstEligibleAt({ savedAt })

    expect(eligibleAt).toBe('2026-03-08T12:00:00.000Z') // 08:00 America/New_York (EDT)
    expect(isEligibleForReview({ savedAt, now: '2026-03-08T11:59:59.999Z' })).toBe(false)
    expect(isEligibleForReview({ savedAt, now: eligibleAt })).toBe(true)
  })

  it('uses the later of save time and last exposure', () => {
    expect(firstEligibleAt({ savedAt: T0 })).toBe(t(24))
    expect(firstEligibleAt({ savedAt: T0, lastExposedAt: t(-5) })).toBe(t(24))
    expect(firstEligibleAt({ savedAt: T0, lastExposedAt: t(12) })).toBe(t(36))
    expect(firstEligibleAt({ savedAt: T0, lastExposedAt: t(24) })).toBe(t(48))
    expect(isEligibleForReview({ savedAt: T0, lastExposedAt: t(24), now: t(48) })).toBe(true)
    expect(isEligibleForReview({ savedAt: T0, lastExposedAt: t(24), now: t(47) })).toBe(false)
  })

  it('reports scheduled before the boundary and due at and after the boundary', () => {
    const item = createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
    })

    expect(
      getReviewStatus(item, {
        now: new Date(Date.parse(t(24)) - 1).toISOString(),
        timeZone: 'Asia/Shanghai',
      }),
    ).toEqual({
      eligibleAt: t(24),
      state: 'scheduled',
      due: false,
      automaticOfferEligible: false,
      manualResumeAvailable: false,
      skippedToday: false,
    })

    expect(
      getReviewStatus(item, {
        now: t(24),
        timeZone: 'Asia/Shanghai',
      }),
    ).toEqual({
      eligibleAt: t(24),
      state: 'due',
      due: true,
      automaticOfferEligible: true,
      manualResumeAvailable: true,
      skippedToday: false,
    })

    expect(() =>
      getReviewStatus(item, {
        now: t(24),
        timeZone: 'Not/AZone',
      }),
    ).toThrow(ScheduleInputError)
  })
})

describe('IANA time zone and local day handling', () => {
  it('derives local calendar dates across UTC and timezone boundaries', () => {
    expect(localDayKey('2026-12-24T15:30:00.000Z', 'Asia/Shanghai')).toBe('2026-12-24')
    expect(localDayKey('2026-12-24T16:00:00.000Z', 'Asia/Shanghai')).toBe('2026-12-25')
    expect(localDayKey('2026-12-24T16:00:00.000Z', 'UTC')).toBe('2026-12-24')
    expect(localDayKey('2026-12-24T16:00:00.000Z', 'America/New_York')).toBe('2026-12-24')
    expect(localDayKey('2026-12-24T23:59:59.999Z', 'UTC')).toBe('2026-12-24')
    expect(localDayKey('2026-12-25T00:00:00.000Z', 'UTC')).toBe('2026-12-25')
    expect(() => localDayKey(T0, 'Not/AZone')).toThrow(ScheduleInputError)
  })

  it('recomputes the skip exclusion against the active timezone', () => {
    const savedAt = '2026-12-24T02:00:00.000Z'
    const item = createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt,
    })
    const skipAt = '2026-12-25T15:30:00.000Z' // 23:30 Dec 25 Shanghai; 10:30 Dec 25 New York
    const skipped = recordSkip(item, {
      skipId: 'skip-1',
      skippedAt: skipAt,
      timeZone: 'Asia/Shanghai',
    })

    expect(
      getReviewStatus(skipped.schedule, {
        now: skipAt,
        timeZone: 'Asia/Shanghai',
      }),
    ).toMatchObject({
      state: 'skipped',
      automaticOfferEligible: false,
      manualResumeAvailable: true,
      skippedToday: true,
    })

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-12-25T16:00:00.000Z', // 00:00 Dec 26 Shanghai
        timeZone: 'Asia/Shanghai',
      }),
    ).toMatchObject({
      state: 'due',
      automaticOfferEligible: true,
      manualResumeAvailable: true,
      skippedToday: false,
    })

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-12-25T16:00:00.000Z', // 11:00 Dec 25 New York
        timeZone: 'America/New_York',
      }),
    ).toMatchObject({
      state: 'skipped',
      automaticOfferEligible: false,
      manualResumeAvailable: true,
      skippedToday: true,
    })

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-12-26T04:59:59.999Z', // 23:59:59.999 Dec 25 New York
        timeZone: 'America/New_York',
      }).automaticOfferEligible,
    ).toBe(false)

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-12-26T05:00:00.000Z', // 00:00 Dec 26 New York
        timeZone: 'America/New_York',
      }),
    ).toMatchObject({
      state: 'due',
      automaticOfferEligible: true,
      manualResumeAvailable: true,
      skippedToday: false,
    })
  })

  it('finds the next local day correctly across a DST transition', () => {
    const item = createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: '2026-03-07T12:00:00.000Z', // due 2026-03-08T12:00Z
    })
    const skipped = recordSkip(item, {
      skipId: 'skip-1',
      skippedAt: '2026-03-08T13:30:00.000Z', // 09:30 EDT, Mar 8
      timeZone: 'America/New_York',
    })

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-03-09T03:30:00.000Z', // 23:30 EDT, Mar 8
        timeZone: 'America/New_York',
      }).skippedToday,
    ).toBe(true)

    expect(
      getReviewStatus(skipped.schedule, {
        now: '2026-03-09T04:00:00.000Z', // 00:00 EDT, Mar 9
        timeZone: 'America/New_York',
      }),
    ).toMatchObject({
      state: 'due',
      automaticOfferEligible: true,
      skippedToday: false,
    })
  })
})

describe('repeated events', () => {
  it('deduplicates repeated event ids and repeated attempt outcomes during replay', () => {
    const history: ReviewHistoryEvent[] = [
      { type: 're_exposed', id: 'exposure-1', exposedAt: t(12) },
      {
        type: 'technical_failure',
        id: 'failure-1',
        attemptId: 'attempt-1',
        occurredAt: t(13),
      },
      { type: 'prompt_invalidated', id: 'invalidated-1', occurredAt: t(14) },
      {
        type: 'outcome_recorded',
        id: 'event-1',
        attemptId: 'attempt-1',
        decisionId: 'decision-1',
        outcome: 'independent',
        completedAt: t(48),
      },
      {
        type: 'review_skipped',
        id: 'skip-1',
        skippedAt: t(121),
      },
    ]

    const first = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: history,
    })

    const repeated = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        ...history,
        history[0]!,
        history[1]!,
        history[2]!,
        history[3]!,
        history[4]!,
        {
          type: 'outcome_recorded',
          id: 'event-1',
          attemptId: 'attempt-1',
          decisionId: 'decision-1',
          outcome: 'assisted',
          completedAt: t(48),
        },
      ],
    })

    expect(repeated).toEqual(first)
    expect(first.schedule).toMatchObject({
      gapIndex: 1,
      dueAt: t(120),
      state: 'skipped',
      lastDecisionId: 'decision-1',
      lastOutcome: 'independent',
      consecutiveInconclusive: 0,
      promptQualityReview: false,
      skippedAt: t(121),
      lastExposedAt: t(48),
      processedAttemptIds: ['attempt-1'],
    })
    expect(first.decisions).toHaveLength(1)
    expect(first.xpAwards).toHaveLength(1)
  })

  it('keeps repeated identical hint and skip requests idempotent', () => {
    const item = createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: t(-2),
    })
    const skipped = recordSkip(item, {
      skipId: 'skip-1',
      skippedAt: t(30),
      timeZone: 'Asia/Shanghai',
    })
    const repeatedSkip = recordSkip(skipped.schedule, {
      skipId: 'skip-1',
      skippedAt: t(31),
      timeZone: 'Asia/Shanghai',
    })

    expect(repeatedSkip.duplicate).toBe(true)
    expect(repeatedSkip.schedule).toBe(skipped.schedule)
    expect(repeatedSkip.schedule.dueAt).toBe(item.dueAt)
    expect(repeatedSkip.schedule.gapIndex).toBe(item.gapIndex)
  })
})
