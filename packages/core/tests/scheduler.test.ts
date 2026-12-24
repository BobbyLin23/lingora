import { describe, expect, it } from 'vitest'

import {
  COMPLETION_XP_REASON,
  EXPLICIT_NO_RECALL_OUTCOME,
  POLICY_VERSION,
  REVIEW_REASONS,
  ScheduleInputError,
  applyDecisionToReviewItem,
  createCompletionXpEvent,
  createFixedClock,
  createInitialReviewItem,
  createReviewScheduler,
  decideNextReview,
  deriveOutcome,
  firstEligibleAt,
  getReviewStatus,
  isEligibleForReview,
  recordReExposure,
  recordSkip,
  replayReviewSchedule,
  requestHint,
  selectNextDueItem,
  sortDueItems,
  wasAssistedBeforeFreeze,
  type ReviewHistoryEvent,
  type ReviewOutcome,
  type ReviewPolicy,
} from '../src/index'

const T0 = '2026-12-24T02:00:00.000Z' // Day 0, 10:00 Asia/Shanghai
const HOUR = 3_600_000

function t(hours: number): string {
  return new Date(Date.parse(T0) + hours * HOUR).toISOString()
}

function makeItem(id = 'item-1', savedAt = T0) {
  return createInitialReviewItem({
    id,
    expressionId: `expression-${id}`,
    savedAt,
  })
}

function outcomeEvent(
  index: number,
  outcome: ReviewOutcome,
  completedAt: string,
  extra: Partial<Extract<ReviewHistoryEvent, { type: 'outcome_recorded' }>> = {},
): Extract<ReviewHistoryEvent, { type: 'outcome_recorded' }> {
  return {
    type: 'outcome_recorded',
    id: `event-${index}`,
    attemptId: `attempt-${index}`,
    decisionId: `decision-${index}`,
    outcome,
    completedAt,
    ...extra,
  }
}

describe('policy.v1 deterministic scheduler', () => {
  it('TC-01: independent delayed use advances the gap and at 3 days', () => {
    const initial = makeItem()

    expect(initial).toMatchObject({
      policyVersion: POLICY_VERSION,
      gapIndex: 0,
      dueAt: t(24),
      state: 'scheduled',
      lastDecisionId: null,
      createdAt: T0,
    })

    const result = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'independent',
      completedAt: t(48),
      previousGapIndex: 0,
    })

    expect(result.decision).toEqual({
      id: 'decision-1',
      attemptId: 'attempt-1',
      policyVersion: 'policy.v1',
      previousGapIndex: 0,
      nextGapIndex: 1,
      nextDueAt: t(120),
      reasonCode: 'independent_use',
      reasonText: 'You used the expression independently; wait longer',
      createdAt: t(48),
    })
    expect(result.gapDays).toBe(3)
    expect(result.consecutiveInconclusive).toBe(0)
    expect(result.promptQualityReview).toBe(false)
    expect(result.xpAward).toEqual({
      attemptId: 'attempt-1',
      amount: 10,
      reason: COMPLETION_XP_REASON,
      createdAt: t(48),
    })

    expect(
      createCompletionXpEvent({
        id: 'xp-1',
        attemptId: 'attempt-1',
        outcome: 'independent',
        createdAt: t(48),
      }),
    ).toEqual({
      id: 'xp-1',
      attemptId: 'attempt-1',
      amount: 10,
      reason: 'review_completed',
      createdAt: t(48),
    })

    expect(applyDecisionToReviewItem(initial, result.decision)).toMatchObject({
      gapIndex: 1,
      dueAt: t(120),
      lastDecisionId: 'decision-1',
      state: 'scheduled',
    })
  })

  it('TC-02: valid alternatives and inconclusive results preserve the gap for 1 day', () => {
    const first = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'valid_alternative',
      completedAt: t(120),
      previousGapIndex: 1,
    })

    expect(first.decision).toMatchObject({
      previousGapIndex: 1,
      nextGapIndex: 1,
      nextDueAt: t(144),
      reasonCode: 'valid_alternative',
      reasonText: 'Recall unresolved; no penalty',
    })
    expect(first.gapDays).toBe(1)
    expect(first.consecutiveInconclusive).toBe(1)
    expect(first.promptQualityReview).toBe(false)

    const second = decideNextReview({
      decisionId: 'decision-2',
      attemptId: 'attempt-2',
      outcome: 'inconclusive',
      completedAt: t(144),
      previousGapIndex: 1,
      previousConsecutiveInconclusive: 1,
    })

    expect(second.decision).toMatchObject({
      previousGapIndex: 1,
      nextGapIndex: 1,
      nextDueAt: t(168),
      reasonCode: 'inconclusive',
      reasonText: 'Recall unresolved; no penalty',
    })
    expect(second.consecutiveInconclusive).toBe(2)
    expect(second.promptQualityReview).toBe(true)
  })

  it('TC-03: a clear miss resets to the first gap and cannot be upgraded by repair', () => {
    const result = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'clear_miss',
      completedAt: t(48),
      previousGapIndex: 3,
    })

    expect(result.decision).toMatchObject({
      previousGapIndex: 3,
      nextGapIndex: 0,
      nextDueAt: t(72),
      reasonCode: 'clear_miss',
      reasonText: 'Rebuild from the first gap',
    })
    expect(result.gapDays).toBe(1)
    expect(result.xpAward.amount).toBe(10)
  })

  it('TC-04: hints advance one level at a time and mark a pre-freeze attempt assisted', () => {
    const first = requestHint([], {
      id: 'hint-1',
      requestedAt: t(0.5),
      text: 'Think about handling very large volumes.',
    })
    expect(first.hint).toMatchObject({ id: 'hint-1', level: 1, requestedAt: t(0.5) })
    expect(first.duplicate).toBe(false)

    const second = requestHint(first.hints, {
      id: 'hint-2',
      requestedAt: t(1),
      text: "Try a two-word expression beginning with 'at …'.",
    })
    expect(second.hint).toMatchObject({ id: 'hint-2', level: 2 })
    expect(second.hints).toHaveLength(2)

    const third = requestHint(second.hints, {
      id: 'hint-3',
      requestedAt: t(1.5),
      text: "Handwritten notes won't work at scale.",
    })
    expect(third.hint.level).toBe(3)

    const fourth = requestHint(third.hints, {
      id: 'hint-4',
      requestedAt: t(1.75),
      text: 'Another model sentence.',
    })
    expect(fourth.hint.level).toBe(3)
    expect(fourth.hints).toHaveLength(4)

    const duplicate = requestHint(second.hints, {
      id: 'hint-2',
      requestedAt: t(9),
      text: 'Ignored duplicate.',
    })
    expect(duplicate.duplicate).toBe(true)
    expect(duplicate.hint.text).toBe("Try a two-word expression beginning with 'at …'.")
    expect(duplicate.hints).toHaveLength(2)

    expect(
      wasAssistedBeforeFreeze({
        hints: second.hints,
        submittedAt: t(2),
      }),
    ).toBe(true)
    expect(
      wasAssistedBeforeFreeze({
        hints: [third.hint],
        submittedAt: t(1),
      }),
    ).toBe(false)
    expect(
      wasAssistedBeforeFreeze({
        sourceOpened: true,
        submittedAt: t(2),
      }),
    ).toBe(true)
    expect(
      wasAssistedBeforeFreeze({
        reExposureEvents: [{ exposedAt: t(1.5) }],
        submittedAt: t(2),
      }),
    ).toBe(true)
    expect(
      wasAssistedBeforeFreeze({
        reExposureEvents: [{ exposedAt: t(3) }],
        submittedAt: t(2),
      }),
    ).toBe(false)

    expect(
      deriveOutcome({
        judgment: 'appropriate_target',
        confidence: 0.9,
        assistedBeforeFreeze: true,
      }),
    ).toBe('assisted')
    expect(
      deriveOutcome({
        judgment: 'appropriate_target',
        confidence: 0.9,
        assistedBeforeFreeze: false,
      }),
    ).toBe('independent')

    const result = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'assisted',
      completedAt: t(2),
      previousGapIndex: 2,
    })

    expect(result.decision).toMatchObject({
      previousGapIndex: 2,
      nextGapIndex: 0,
      nextDueAt: t(26),
      reasonCode: 'assisted_use',
      reasonText: 'You used help; retry unaided sooner',
    })
  })

  it('TC-05: explicit recall failure is a clear miss and low confidence never becomes a miss', () => {
    expect(EXPLICIT_NO_RECALL_OUTCOME).toBe('clear_miss')
    expect(
      deriveOutcome({
        judgment: 'no_recall',
        confidence: 0.9,
        assistedBeforeFreeze: false,
      }),
    ).toBe('clear_miss')
    expect(
      deriveOutcome({
        judgment: 'inappropriate_target',
        confidence: 0.69,
        assistedBeforeFreeze: false,
      }),
    ).toBe('inconclusive')
    expect(
      deriveOutcome({
        judgment: 'no_recall',
        confidence: 0.5,
        assistedBeforeFreeze: false,
      }),
    ).toBe('inconclusive')
    expect(
      deriveOutcome({
        judgment: 'appropriate_target',
        confidence: 0.699,
        assistedBeforeFreeze: false,
      }),
    ).toBe('inconclusive')
    expect(
      deriveOutcome({
        judgment: 'inappropriate_target',
        confidence: 0.7,
        assistedBeforeFreeze: false,
      }),
    ).toBe('clear_miss')

    const result = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'clear_miss',
      completedAt: t(48),
      previousGapIndex: 2,
    })

    expect(result.decision.nextGapIndex).toBe(0)
    expect(result.decision.nextDueAt).toBe(t(72))
    expect(result.consecutiveInconclusive).toBe(0)
  })

  it('TC-06: re-exposure delays independent eligibility by 24 hours', () => {
    const initial = makeItem()
    const exposed = recordReExposure(initial, {
      exposureId: 'exposure-1',
      exposedAt: t(12),
    })
    expect(exposed.schedule.lastExposedAt).toBe(t(12))
    expect(exposed.duplicate).toBe(false)

    const duplicate = recordReExposure(exposed.schedule, {
      exposureId: 'exposure-1',
      exposedAt: t(15),
    })
    expect(duplicate.duplicate).toBe(true)
    expect(duplicate.schedule.lastExposedAt).toBe(t(12))

    const older = recordReExposure(exposed.schedule, {
      exposureId: 'exposure-2',
      exposedAt: t(10),
    })
    expect(older.schedule.lastExposedAt).toBe(t(12))

    expect(firstEligibleAt({ savedAt: T0, lastExposedAt: t(12) })).toBe(t(36))
    expect(isEligibleForReview({ savedAt: T0, lastExposedAt: t(12), now: t(36) })).toBe(true)
    const justBefore = new Date(Date.parse(t(36)) - 1).toISOString()
    expect(isEligibleForReview({ savedAt: T0, lastExposedAt: t(12), now: justBefore })).toBe(false)

    expect(() =>
      replayReviewSchedule({
        id: 'item-1',
        expressionId: 'expression-1',
        savedAt: T0,
        events: [
          { type: 're_exposed', id: 'exposure-1', exposedAt: t(12) },
          outcomeEvent(1, 'independent', t(30)),
        ],
      }),
    ).toThrow(ScheduleInputError)

    const replayed = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        { type: 're_exposed', id: 'exposure-1', exposedAt: t(12) },
        outcomeEvent(1, 'independent', t(36)),
      ],
    })
    expect(replayed.schedule.gapIndex).toBe(1)
    expect(replayed.schedule.dueAt).toBe(t(108))
  })

  it('TC-07: an invalidated prompt changes no schedule and awards no XP', () => {
    const replayed = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [{ type: 'prompt_invalidated', id: 'incident-1', occurredAt: t(2) }],
    })

    expect(replayed.schedule).toMatchObject({
      gapIndex: 0,
      dueAt: t(24),
      lastDecisionId: null,
      lastOutcome: null,
    })
    expect(replayed.decisions).toEqual([])
    expect(replayed.xpAwards).toEqual([])
    expect(replayed.schedule.appliedEventIds).toEqual(['incident-1'])

    const status = getReviewStatus(replayed.schedule, {
      now: t(24),
      timeZone: 'Asia/Shanghai',
    })
    expect(status.state).toBe('due')
  })

  it('TC-08: technical failure leaves schedule intact; retry produces one outcome and one XP', () => {
    const replayed = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        {
          type: 'technical_failure',
          id: 'failure-1',
          attemptId: 'attempt-1',
          occurredAt: t(25),
        },
        outcomeEvent(1, 'independent', t(25)),
      ],
    })

    expect(replayed.decisions).toHaveLength(1)
    expect(replayed.xpAwards).toHaveLength(1)
    expect(replayed.schedule.gapIndex).toBe(1)
    expect(replayed.schedule.dueAt).toBe(t(97))
    expect(replayed.schedule.processedAttemptIds).toEqual(['attempt-1'])

    const withDuplicate = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        {
          type: 'technical_failure',
          id: 'failure-1',
          attemptId: 'attempt-1',
          occurredAt: t(25),
        },
        outcomeEvent(1, 'independent', t(25)),
        outcomeEvent(1, 'independent', t(25)),
        outcomeEvent(2, 'assisted', t(26), {
          attemptId: 'attempt-1',
          decisionId: 'decision-2',
        }),
      ],
    })

    expect(withDuplicate.decisions).toHaveLength(1)
    expect(withDuplicate.xpAwards).toHaveLength(1)
    expect(withDuplicate.schedule.gapIndex).toBe(1)
    expect(withDuplicate.schedule.dueAt).toBe(t(97))
    expect(withDuplicate.schedule.processedAttemptIds).toEqual(['attempt-1'])
  })

  it('TC-09: skip keeps the item due, yields to the next oldest, and resets on the next local day', () => {
    const itemZ = makeItem('item-z', t(-2))
    const itemA = makeItem('item-a', t(0))
    const itemB = makeItem('item-b', t(0))
    const itemC = makeItem('item-c', t(1))
    const items = [itemC, itemB, itemA, itemZ]

    const ordered = sortDueItems(items, { now: t(30), timeZone: 'Asia/Shanghai' })
    expect(ordered.map((item) => item.id)).toEqual(['item-z', 'item-a', 'item-b', 'item-c'])
    expect(selectNextDueItem(items, { now: t(30), timeZone: 'Asia/Shanghai' })?.id).toBe('item-z')

    const skipped = recordSkip(itemZ, {
      skipId: 'skip-1',
      skippedAt: t(30),
      timeZone: 'Asia/Shanghai',
    })

    expect(skipped.duplicate).toBe(false)
    expect(skipped.xpAward).toBeNull()
    expect(skipped.reasonCode).toBe('skipped')
    expect(skipped.reasonText).toBe('Keep available; retry when ready')
    expect(skipped.schedule).toMatchObject({
      gapIndex: 0,
      dueAt: itemZ.dueAt,
      skippedAt: t(30),
      state: 'skipped',
    })
    expect(skipped.schedule.appliedEventIds).toEqual(['skip-1'])

    const skippedStatus = getReviewStatus(skipped.schedule, {
      now: t(30),
      timeZone: 'Asia/Shanghai',
    })
    expect(skippedStatus).toEqual({
      eligibleAt: itemZ.dueAt,
      state: 'skipped',
      due: true,
      automaticOfferEligible: false,
      manualResumeAvailable: true,
      skippedToday: true,
    })

    const afterSkip = [...items.filter((item) => item.id !== 'item-z'), skipped.schedule]
    expect(selectNextDueItem(afterSkip, { now: t(30), timeZone: 'Asia/Shanghai' })?.id).toBe(
      'item-a',
    )
    expect(
      selectNextDueItem(afterSkip, {
        now: t(30),
        timeZone: 'Asia/Shanghai',
        mode: 'manual',
      })?.id,
    ).toBe('item-z')

    const laterSameDay = getReviewStatus(skipped.schedule, {
      now: t(31),
      timeZone: 'Asia/Shanghai',
    })
    expect(laterSameDay.skippedToday).toBe(true)
    expect(laterSameDay.automaticOfferEligible).toBe(false)

    const duplicateSkip = recordSkip(skipped.schedule, {
      skipId: 'skip-1',
      skippedAt: t(31),
      timeZone: 'Asia/Shanghai',
    })
    expect(duplicateSkip.duplicate).toBe(true)
    expect(duplicateSkip.schedule).toBe(skipped.schedule)

    const secondSkip = recordSkip(skipped.schedule, {
      skipId: 'skip-2',
      skippedAt: t(31),
      timeZone: 'Asia/Shanghai',
    })
    expect(secondSkip.duplicate).toBe(false)
    expect(secondSkip.schedule.skippedAt).toBe(t(31))
    expect(secondSkip.schedule.appliedEventIds).toEqual(['skip-1', 'skip-2'])

    const lastMillisecondOfLocalDay = new Date(Date.parse(t(38)) - 1).toISOString()
    expect(
      getReviewStatus(secondSkip.schedule, {
        now: lastMillisecondOfLocalDay,
        timeZone: 'Asia/Shanghai',
      }).automaticOfferEligible,
    ).toBe(false)

    const nextLocalDay = getReviewStatus(secondSkip.schedule, {
      now: t(38),
      timeZone: 'Asia/Shanghai',
    })
    expect(nextLocalDay).toMatchObject({
      state: 'due',
      due: true,
      automaticOfferEligible: true,
      manualResumeAvailable: true,
      skippedToday: false,
    })
  })

  it('TC-10: two consecutive inconclusive results preserve level and flag prompt quality review', () => {
    const first = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'valid_alternative',
      completedAt: t(48),
      previousGapIndex: 2,
    })
    expect(first.decision.nextGapIndex).toBe(2)
    expect(first.decision.nextDueAt).toBe(t(72))
    expect(first.consecutiveInconclusive).toBe(1)
    expect(first.promptQualityReview).toBe(false)

    const second = decideNextReview({
      decisionId: 'decision-2',
      attemptId: 'attempt-2',
      outcome: 'inconclusive',
      completedAt: t(72),
      previousGapIndex: 2,
      previousConsecutiveInconclusive: 1,
    })
    expect(second.decision.nextGapIndex).toBe(2)
    expect(second.decision.nextDueAt).toBe(t(96))
    expect(second.consecutiveInconclusive).toBe(2)
    expect(second.promptQualityReview).toBe(true)
  })

  it('TC-11: replay is idempotent and correction recomputes later due dates', () => {
    const history: ReviewHistoryEvent[] = [
      outcomeEvent(1, 'independent', t(48)),
      outcomeEvent(2, 'clear_miss', t(120)),
      outcomeEvent(3, 'independent', t(144)),
    ]

    const replayed = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: history,
    })

    expect(replayed.decisions.map((decision) => decision.id)).toEqual([
      'decision-1',
      'decision-2',
      'decision-3',
    ])
    expect(replayed.decisions.map((decision) => decision.nextGapIndex)).toEqual([1, 0, 1])
    expect(replayed.decisions.map((decision) => decision.nextDueAt)).toEqual([
      t(120),
      t(144),
      t(216),
    ])
    expect(replayed.xpAwards).toHaveLength(3)
    expect(replayed.schedule).toMatchObject({
      gapIndex: 1,
      dueAt: t(216),
      lastDecisionId: 'decision-3',
      lastOutcome: 'independent',
      processedAttemptIds: ['attempt-1', 'attempt-2', 'attempt-3'],
    })

    const withDuplicates = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        ...history,
        history[1]!,
        outcomeEvent(4, 'assisted', t(145), {
          attemptId: 'attempt-3',
          decisionId: 'decision-4',
        }),
      ],
    })
    expect(withDuplicates.decisions).toHaveLength(3)
    expect(withDuplicates.xpAwards).toHaveLength(3)
    expect(withDuplicates.schedule.gapIndex).toBe(1)
    expect(withDuplicates.schedule.dueAt).toBe(t(216))

    const corrected = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        ...history,
        outcomeEvent(2, 'valid_alternative', t(120), {
          id: 'event-2-corrected',
          decisionId: 'decision-2-corrected',
          supersedesEventId: 'event-2',
        }),
      ],
    })

    expect(corrected.decisions.map((decision) => decision.id)).toEqual([
      'decision-1',
      'decision-2-corrected',
      'decision-3',
    ])
    expect(corrected.decisions.map((decision) => decision.nextGapIndex)).toEqual([1, 1, 2])
    expect(corrected.decisions.map((decision) => decision.nextDueAt)).toEqual([
      t(120),
      t(144),
      t(312),
    ])
    expect(corrected.decisions[1]).toMatchObject({
      reasonCode: 'valid_alternative',
      reasonText: 'Recall unresolved; no penalty',
    })
    expect(corrected.schedule.gapIndex).toBe(2)
    expect(corrected.schedule.dueAt).toBe(t(312))
    expect(corrected.xpAwards).toHaveLength(3)
  })

  it('TC-12: every first recorded outcome earns 10 completion XP once', () => {
    const outcomes: ReviewOutcome[] = [
      'independent',
      'assisted',
      'clear_miss',
      'valid_alternative',
      'inconclusive',
    ]

    for (const [index, outcome] of outcomes.entries()) {
      const result = decideNextReview({
        decisionId: `decision-${index}`,
        attemptId: `attempt-${index}`,
        outcome,
        completedAt: t(48),
        previousGapIndex: 1,
      })
      expect(result.xpAward).toMatchObject({
        attemptId: `attempt-${index}`,
        amount: 10,
        reason: 'review_completed',
      })
    }

    const replay = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events: [
        outcomeEvent(1, 'independent', t(24)),
        {
          type: 'review_skipped',
          id: 'skip-1',
          skippedAt: t(25),
        },
        {
          type: 'technical_failure',
          id: 'failure-1',
          occurredAt: t(26),
        },
        {
          type: 'prompt_invalidated',
          id: 'invalidated-1',
          occurredAt: t(27),
        },
      ],
    })
    expect(replay.xpAwards).toHaveLength(1)
    expect(replay.xpAwards[0]?.amount).toBe(10)
  })

  it('repeats the 30-day gap after uninterrupted independent successes', () => {
    const events: ReviewHistoryEvent[] = [
      outcomeEvent(1, 'independent', t(24)),
      outcomeEvent(2, 'independent', t(96)),
      outcomeEvent(3, 'independent', t(264)),
      outcomeEvent(4, 'independent', t(600)),
      outcomeEvent(5, 'independent', t(1320)),
      outcomeEvent(6, 'independent', t(2040)),
    ]
    const replayed = replayReviewSchedule({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      events,
    })

    expect(replayed.decisions.map((decision) => decision.nextGapIndex)).toEqual([1, 2, 3, 4, 4, 4])
    expect(replayed.decisions.map((decision) => decision.nextDueAt)).toEqual([
      t(96),
      t(264),
      t(600),
      t(1320),
      t(2040),
      t(2760),
    ])
    expect(replayed.schedule).toMatchObject({
      gapIndex: 4,
      dueAt: t(2760),
    })
  })

  it('keeps custom policy values configurable, including the inconclusive retry interval', () => {
    const customPolicy: ReviewPolicy = {
      version: 'policy.test',
      gapLadderDays: [2, 5],
      minimumDelayHours: 12,
      inconclusiveRetryDays: 2,
      promptQualityReviewThreshold: 3,
      confidenceThreshold: 0.8,
      hintLevelCount: 2,
      xpPerCompletedOutcome: 25,
    }

    const item = createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
      savedAt: T0,
      policy: customPolicy,
    })
    expect(item.dueAt).toBe(t(12))

    const result = decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'inconclusive',
      completedAt: t(24),
      previousGapIndex: 1,
      policy: customPolicy,
    })
    expect(result.decision).toMatchObject({
      policyVersion: 'policy.test',
      previousGapIndex: 1,
      nextGapIndex: 1,
      nextDueAt: t(72),
    })
    expect(result.xpAward.amount).toBe(25)
  })

  it('uses the injected clock for scheduler operations', () => {
    const clock = createFixedClock(t(30))
    const scheduler = createReviewScheduler({ clock })

    expect(scheduler.now()).toBe(t(30))
    const item = scheduler.createInitialReviewItem({
      id: 'item-1',
      expressionId: 'expression-1',
    })
    expect(item.createdAt).toBe(t(30))
    expect(item.dueAt).toBe(t(54))

    const dueItem = makeItem('item-due', t(-2))
    const skipped = scheduler.recordSkip(dueItem, {
      skipId: 'skip-1',
      timeZone: 'Asia/Shanghai',
    })
    expect(skipped.schedule.skippedAt).toBe(t(30))

    const decision = scheduler.decideNextReview({
      decisionId: 'decision-1',
      attemptId: 'attempt-1',
      outcome: 'independent',
      previousGapIndex: 1,
    })
    expect(decision.decision.createdAt).toBe(t(30))
    expect(decision.decision.nextDueAt).toBe(t(198))
  })

  it('rejects malformed inputs and impossible schedule transitions', () => {
    expect(() =>
      createInitialReviewItem({
        id: 'item-1',
        expressionId: 'expression-1',
        savedAt: '2026-12-24T10:00:00',
      }),
    ).toThrow(ScheduleInputError)

    expect(() =>
      decideNextReview({
        decisionId: 'decision-1',
        attemptId: 'attempt-1',
        outcome: 'independent',
        completedAt: T0,
        previousGapIndex: 9,
      }),
    ).toThrow(ScheduleInputError)

    expect(() =>
      decideNextReview({
        decisionId: 'decision-1',
        attemptId: 'attempt-1',
        outcome: 'unknown' as ReviewOutcome,
        completedAt: T0,
        previousGapIndex: 0,
      }),
    ).toThrow(ScheduleInputError)

    expect(() =>
      requestHint([], {
        id: 'hint-1',
        requestedAt: T0,
        text: '   ',
      }),
    ).toThrow(ScheduleInputError)

    expect(() =>
      recordSkip(makeItem(), {
        skipId: 'skip-1',
        skippedAt: t(1),
        timeZone: 'Asia/Shanghai',
      }),
    ).toThrow(ScheduleInputError)

    expect(REVIEW_REASONS.initial).toEqual({
      code: 'first_delayed_review',
      text: 'First delayed review',
    })
  })
})
