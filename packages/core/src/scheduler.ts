import { ScheduleInputError } from './errors'
import { requestHint, type HintEvent, type HintRequestResult } from './hints'
import {
  COMPLETION_XP_REASON,
  REVIEW_REASONS,
  assertReviewOutcome,
  resolvePolicy,
  type ReviewOutcome,
  type ReviewPolicy,
  type ReviewReason,
  type ReviewReasonCode,
} from './policy'
import {
  addDays,
  addHours,
  instantFromClock,
  localDayKey,
  parseInstant,
  toUtcInstant,
  type Clock,
  type UtcInstant,
} from './time'

export type ReviewItemState =
  | 'scheduled'
  | 'due'
  | 'drafting'
  | 'evaluating'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'invalidated'

export interface ReviewItem {
  readonly id: string
  readonly expressionId: string
  readonly policyVersion: string
  readonly gapIndex: number
  readonly dueAt: UtcInstant
  readonly state: ReviewItemState
  readonly lastDecisionId: string | null
  readonly createdAt: UtcInstant
}

export interface ReviewDecision {
  readonly id: string
  readonly attemptId: string
  readonly policyVersion: string
  readonly previousGapIndex: number
  readonly nextGapIndex: number
  readonly nextDueAt: UtcInstant
  readonly reasonCode: ReviewReasonCode
  readonly reasonText: string
  readonly createdAt: UtcInstant
}

export interface XpAward {
  readonly attemptId: string
  readonly amount: number
  readonly reason: string
  readonly createdAt: UtcInstant
}

export interface XpEvent extends XpAward {
  readonly id: string
}

export interface ReviewScheduleState extends ReviewItem {
  readonly lastExposedAt: UtcInstant
  readonly lastOutcome: ReviewOutcome | null
  readonly consecutiveInconclusive: number
  readonly promptQualityReview: boolean
  readonly skippedAt: UtcInstant | null
  readonly appliedEventIds: readonly string[]
  readonly processedAttemptIds: readonly string[]
}

export interface OutcomeRecordedEvent {
  readonly type: 'outcome_recorded'
  readonly id: string
  readonly attemptId: string
  readonly decisionId: string
  readonly outcome: ReviewOutcome
  readonly completedAt: UtcInstant
  readonly supersedesEventId?: string
}

export interface ReviewSkippedEvent {
  readonly type: 'review_skipped'
  readonly id: string
  readonly skippedAt: UtcInstant
}

export interface TechnicalFailureEvent {
  readonly type: 'technical_failure'
  readonly id: string
  readonly occurredAt: UtcInstant
  readonly attemptId?: string
}

export interface PromptInvalidatedEvent {
  readonly type: 'prompt_invalidated'
  readonly id: string
  readonly occurredAt: UtcInstant
  readonly attemptId?: string
}

export interface ReExposureEvent {
  readonly type: 're_exposed'
  readonly id: string
  readonly exposedAt: UtcInstant
}

export type ReviewHistoryEvent =
  | OutcomeRecordedEvent
  | ReviewSkippedEvent
  | TechnicalFailureEvent
  | PromptInvalidatedEvent
  | ReExposureEvent

export interface FirstEligibleInput {
  readonly savedAt: UtcInstant
  readonly lastExposedAt?: UtcInstant
  readonly policy?: ReviewPolicy
}

export function firstEligibleAt(input: FirstEligibleInput): UtcInstant {
  const policy = resolvePolicy(input.policy)
  const savedAt = toUtcInstant(input.savedAt)
  const baseMilliseconds = input.lastExposedAt
    ? Math.max(parseInstant(savedAt), parseInstant(input.lastExposedAt))
    : parseInstant(savedAt)

  return addHours(new Date(baseMilliseconds).toISOString(), policy.minimumDelayHours)
}

export function isEligibleForReview(
  input: FirstEligibleInput & { readonly now: UtcInstant },
): boolean {
  return parseInstant(input.now) >= parseInstant(firstEligibleAt(input))
}

function assertNonEmpty(value: string, label: string): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ScheduleInputError(`${label} is required`)
  }
}

function gapDaysAt(policy: ReviewPolicy, gapIndex: number): number {
  const days = policy.gapLadderDays[gapIndex]
  if (days === undefined) {
    throw new ScheduleInputError(`Gap index ${gapIndex} is outside the policy ladder`)
  }
  return days
}

function assertGapIndex(value: number, policy: ReviewPolicy, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value >= policy.gapLadderDays.length) {
    throw new ScheduleInputError(
      `${label} must be an integer between 0 and ${policy.gapLadderDays.length - 1}`,
    )
  }
}

export interface CreateReviewItemInput {
  readonly id: string
  readonly expressionId: string
  readonly savedAt: UtcInstant
  readonly policy?: ReviewPolicy
}

export function createInitialReviewItem(input: CreateReviewItemInput): ReviewScheduleState {
  const policy = resolvePolicy(input.policy)
  assertNonEmpty(input.id, 'Review item id')
  assertNonEmpty(input.expressionId, 'Expression id')
  const savedAt = toUtcInstant(input.savedAt)

  return {
    id: input.id,
    expressionId: input.expressionId,
    policyVersion: policy.version,
    gapIndex: 0,
    dueAt: firstEligibleAt({ savedAt, policy }),
    state: 'scheduled',
    lastDecisionId: null,
    createdAt: savedAt,
    lastExposedAt: savedAt,
    lastOutcome: null,
    consecutiveInconclusive: 0,
    promptQualityReview: false,
    skippedAt: null,
    appliedEventIds: [],
    processedAttemptIds: [],
  }
}

export interface DecideReviewInput {
  readonly decisionId: string
  readonly attemptId: string
  readonly outcome: ReviewOutcome
  readonly completedAt: UtcInstant
  readonly previousGapIndex: number
  readonly previousConsecutiveInconclusive?: number
  readonly policy?: ReviewPolicy
}

export interface OutcomeDecisionResult {
  readonly decision: ReviewDecision
  readonly gapDays: number
  readonly consecutiveInconclusive: number
  readonly promptQualityReview: boolean
  readonly xpAward: XpAward
}

export function decideNextReview(input: DecideReviewInput): OutcomeDecisionResult {
  const policy = resolvePolicy(input.policy)
  assertNonEmpty(input.decisionId, 'Decision id')
  assertNonEmpty(input.attemptId, 'Attempt id')
  assertReviewOutcome(input.outcome)
  assertGapIndex(input.previousGapIndex, policy, 'previousGapIndex')

  const completedAt = toUtcInstant(input.completedAt)
  const previousConsecutive = input.previousConsecutiveInconclusive ?? 0
  if (!Number.isInteger(previousConsecutive) || previousConsecutive < 0) {
    throw new ScheduleInputError('previousConsecutiveInconclusive must be a non-negative integer')
  }

  const lastGapIndex = policy.gapLadderDays.length - 1
  let nextGapIndex: number
  let nextDueDays: number
  let reason: ReviewReason

  switch (input.outcome) {
    case 'independent':
      nextGapIndex = Math.min(input.previousGapIndex + 1, lastGapIndex)
      nextDueDays = gapDaysAt(policy, nextGapIndex)
      reason = REVIEW_REASONS.independent
      break
    case 'assisted':
      nextGapIndex = 0
      nextDueDays = gapDaysAt(policy, 0)
      reason = REVIEW_REASONS.assisted
      break
    case 'clear_miss':
      nextGapIndex = 0
      nextDueDays = gapDaysAt(policy, 0)
      reason = REVIEW_REASONS.clearMiss
      break
    case 'valid_alternative':
      nextGapIndex = input.previousGapIndex
      nextDueDays = policy.inconclusiveRetryDays
      reason = REVIEW_REASONS.validAlternative
      break
    case 'inconclusive':
      nextGapIndex = input.previousGapIndex
      nextDueDays = policy.inconclusiveRetryDays
      reason = REVIEW_REASONS.inconclusive
      break
    default:
      throw new ScheduleInputError(`Unknown review outcome: ${String(input.outcome)}`)
  }

  const isInconclusiveOutcome =
    input.outcome === 'valid_alternative' || input.outcome === 'inconclusive'
  const consecutiveInconclusive = isInconclusiveOutcome ? previousConsecutive + 1 : 0
  const promptQualityReview =
    isInconclusiveOutcome && consecutiveInconclusive >= policy.promptQualityReviewThreshold
  const nextDueAt = addDays(completedAt, nextDueDays)

  return {
    decision: {
      id: input.decisionId,
      attemptId: input.attemptId,
      policyVersion: policy.version,
      previousGapIndex: input.previousGapIndex,
      nextGapIndex,
      nextDueAt,
      reasonCode: reason.code,
      reasonText: reason.text,
      createdAt: completedAt,
    },
    gapDays: nextDueDays,
    consecutiveInconclusive,
    promptQualityReview,
    xpAward: {
      attemptId: input.attemptId,
      amount: policy.xpPerCompletedOutcome,
      reason: COMPLETION_XP_REASON,
      createdAt: completedAt,
    },
  }
}

export function applyDecisionToReviewItem<T extends ReviewItem>(
  item: T,
  decision: ReviewDecision,
): T {
  return {
    ...item,
    policyVersion: decision.policyVersion,
    gapIndex: decision.nextGapIndex,
    dueAt: decision.nextDueAt,
    state: 'scheduled',
    lastDecisionId: decision.id,
  }
}

export interface CompletionXpEventInput {
  readonly id: string
  readonly attemptId: string
  readonly outcome: ReviewOutcome
  readonly createdAt: UtcInstant
  readonly policy?: ReviewPolicy
}

export function createCompletionXpEvent(input: CompletionXpEventInput): XpEvent {
  const policy = resolvePolicy(input.policy)
  assertNonEmpty(input.id, 'XP event id')
  assertNonEmpty(input.attemptId, 'Attempt id')
  assertReviewOutcome(input.outcome)

  return {
    id: input.id,
    attemptId: input.attemptId,
    amount: policy.xpPerCompletedOutcome,
    reason: COMPLETION_XP_REASON,
    createdAt: toUtcInstant(input.createdAt),
  }
}

export interface ReviewStatusContext {
  readonly now: UtcInstant
  readonly timeZone: string
  readonly policy?: ReviewPolicy
}

export interface ReviewStatus {
  readonly eligibleAt: UtcInstant
  readonly state: 'scheduled' | 'due' | 'skipped'
  readonly due: boolean
  readonly automaticOfferEligible: boolean
  readonly manualResumeAvailable: boolean
  readonly skippedToday: boolean
}

export function getReviewStatus(
  schedule: Pick<ReviewScheduleState, 'dueAt' | 'lastExposedAt' | 'skippedAt'>,
  context: ReviewStatusContext,
): ReviewStatus {
  const policy = resolvePolicy(context.policy)
  const now = toUtcInstant(context.now)
  const dueAt = toUtcInstant(schedule.dueAt)
  const exposureDueAt = addHours(toUtcInstant(schedule.lastExposedAt), policy.minimumDelayHours)
  const eligibleAt = parseInstant(dueAt) >= parseInstant(exposureDueAt) ? dueAt : exposureDueAt
  const today = localDayKey(now, context.timeZone)

  if (parseInstant(now) < parseInstant(eligibleAt)) {
    return {
      eligibleAt,
      state: 'scheduled',
      due: false,
      automaticOfferEligible: false,
      manualResumeAvailable: false,
      skippedToday: false,
    }
  }

  const skippedToday =
    schedule.skippedAt !== null && localDayKey(schedule.skippedAt, context.timeZone) === today

  if (skippedToday) {
    return {
      eligibleAt,
      state: 'skipped',
      due: true,
      automaticOfferEligible: false,
      manualResumeAvailable: true,
      skippedToday: true,
    }
  }

  return {
    eligibleAt,
    state: 'due',
    due: true,
    automaticOfferEligible: true,
    manualResumeAvailable: true,
    skippedToday: false,
  }
}

export interface SelectDueContext extends ReviewStatusContext {
  readonly mode?: 'automatic' | 'manual'
}

function compareDueItems(a: ReviewScheduleState, b: ReviewScheduleState): number {
  const dueDifference = parseInstant(a.dueAt) - parseInstant(b.dueAt)
  if (dueDifference !== 0) {
    return dueDifference
  }

  const savedDifference = parseInstant(a.createdAt) - parseInstant(b.createdAt)
  if (savedDifference !== 0) {
    return savedDifference
  }

  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

export function sortDueItems(
  items: readonly ReviewScheduleState[],
  context: SelectDueContext,
): ReviewScheduleState[] {
  const mode = context.mode ?? 'automatic'

  return items
    .filter((item) => {
      const status = getReviewStatus(item, context)
      return mode === 'manual' ? status.manualResumeAvailable : status.automaticOfferEligible
    })
    .sort(compareDueItems)
}

export function selectNextDueItem(
  items: readonly ReviewScheduleState[],
  context: SelectDueContext,
): ReviewScheduleState | null {
  return sortDueItems(items, context)[0] ?? null
}

export interface RecordSkipInput {
  readonly skipId: string
  readonly skippedAt: UtcInstant
  readonly timeZone: string
  readonly policy?: ReviewPolicy
}

export interface SkipDecisionResult {
  readonly schedule: ReviewScheduleState
  readonly event: ReviewSkippedEvent
  readonly duplicate: boolean
  readonly xpAward: null
  readonly reasonCode: ReviewReasonCode
  readonly reasonText: string
}

export function recordSkip(
  schedule: ReviewScheduleState,
  input: RecordSkipInput,
): SkipDecisionResult {
  const policy = resolvePolicy(input.policy)
  assertNonEmpty(input.skipId, 'Skip id')
  const skippedAt = toUtcInstant(input.skippedAt)
  const event: ReviewSkippedEvent = {
    type: 'review_skipped',
    id: input.skipId,
    skippedAt,
  }

  if (schedule.appliedEventIds.includes(input.skipId)) {
    return {
      schedule,
      event,
      duplicate: true,
      xpAward: null,
      reasonCode: REVIEW_REASONS.skipped.code,
      reasonText: REVIEW_REASONS.skipped.text,
    }
  }

  const status = getReviewStatus(schedule, {
    now: skippedAt,
    timeZone: input.timeZone,
    policy,
  })
  if (!status.manualResumeAvailable) {
    throw new ScheduleInputError('Cannot skip a review that is not due')
  }

  return {
    schedule: {
      ...schedule,
      state: 'skipped',
      skippedAt,
      appliedEventIds: [...schedule.appliedEventIds, input.skipId],
    },
    event,
    duplicate: false,
    xpAward: null,
    reasonCode: REVIEW_REASONS.skipped.code,
    reasonText: REVIEW_REASONS.skipped.text,
  }
}

export interface RecordReExposureInput {
  readonly exposureId: string
  readonly exposedAt: UtcInstant
}

export interface RecordReExposureResult {
  readonly schedule: ReviewScheduleState
  readonly event: ReExposureEvent
  readonly duplicate: boolean
}

export function recordReExposure(
  schedule: ReviewScheduleState,
  input: RecordReExposureInput,
): RecordReExposureResult {
  assertNonEmpty(input.exposureId, 'Exposure id')
  const exposedAt = toUtcInstant(input.exposedAt)
  const event: ReExposureEvent = {
    type: 're_exposed',
    id: input.exposureId,
    exposedAt,
  }

  if (schedule.appliedEventIds.includes(input.exposureId)) {
    return {
      schedule,
      event,
      duplicate: true,
    }
  }

  const lastExposedAt =
    parseInstant(exposedAt) > parseInstant(schedule.lastExposedAt)
      ? exposedAt
      : toUtcInstant(schedule.lastExposedAt)

  return {
    schedule: {
      ...schedule,
      lastExposedAt,
      appliedEventIds: [...schedule.appliedEventIds, input.exposureId],
    },
    event,
    duplicate: false,
  }
}

function normalizeHistoryEvent(event: ReviewHistoryEvent): ReviewHistoryEvent {
  assertNonEmpty(event.id, 'Event id')

  switch (event.type) {
    case 'outcome_recorded':
      assertNonEmpty(event.attemptId, 'Attempt id')
      assertNonEmpty(event.decisionId, 'Decision id')
      assertReviewOutcome(event.outcome)
      if (event.supersedesEventId !== undefined && event.supersedesEventId.trim().length === 0) {
        throw new ScheduleInputError('supersedesEventId must not be empty')
      }
      return {
        ...event,
        completedAt: toUtcInstant(event.completedAt),
      }
    case 'review_skipped':
      return {
        ...event,
        skippedAt: toUtcInstant(event.skippedAt),
      }
    case 'technical_failure':
    case 'prompt_invalidated':
      return {
        ...event,
        occurredAt: toUtcInstant(event.occurredAt),
      }
    case 're_exposed':
      return {
        ...event,
        exposedAt: toUtcInstant(event.exposedAt),
      }
  }
}

function historyEventInstant(event: ReviewHistoryEvent): UtcInstant {
  switch (event.type) {
    case 'outcome_recorded':
      return event.completedAt
    case 'review_skipped':
      return event.skippedAt
    case 'technical_failure':
    case 'prompt_invalidated':
      return event.occurredAt
    case 're_exposed':
      return event.exposedAt
  }
}

export interface ReplayReviewInput {
  readonly id: string
  readonly expressionId: string
  readonly savedAt: UtcInstant
  readonly events?: readonly ReviewHistoryEvent[]
  readonly policy?: ReviewPolicy
}

export interface ReplayedReview {
  readonly schedule: ReviewScheduleState
  readonly decisions: readonly ReviewDecision[]
  readonly xpAwards: readonly XpAward[]
}

export function replayReviewSchedule(input: ReplayReviewInput): ReplayedReview {
  const policy = resolvePolicy(input.policy)
  const initial = createInitialReviewItem({
    id: input.id,
    expressionId: input.expressionId,
    savedAt: input.savedAt,
    policy,
  })

  const uniqueEvents: ReviewHistoryEvent[] = []
  const seenIds = new Set<string>()

  for (const rawEvent of input.events ?? []) {
    const event = normalizeHistoryEvent(rawEvent)
    if (seenIds.has(event.id)) {
      continue
    }
    seenIds.add(event.id)
    uniqueEvents.push(event)
  }

  const eventsById = new Map(uniqueEvents.map((event) => [event.id, event]))
  const supersededIds = new Set<string>()

  for (const event of uniqueEvents) {
    if (event.type !== 'outcome_recorded' || !event.supersedesEventId) {
      continue
    }
    if (event.supersedesEventId === event.id) {
      throw new ScheduleInputError('An outcome event cannot supersede itself')
    }
    const superseded = eventsById.get(event.supersedesEventId)
    if (!superseded) {
      throw new ScheduleInputError(`Unknown superseded event: ${event.supersedesEventId}`)
    }
    if (superseded.type !== 'outcome_recorded') {
      throw new ScheduleInputError('Only an outcome event can be superseded')
    }
    supersededIds.add(event.supersedesEventId)
  }

  const orderedEvents = uniqueEvents
    .filter((event) => !supersededIds.has(event.id))
    .map((event, index) => ({
      event,
      index,
      milliseconds: parseInstant(historyEventInstant(event)),
    }))
    .sort((a, b) => a.milliseconds - b.milliseconds || a.index - b.index)
    .map(({ event }) => event)

  const decisions: ReviewDecision[] = []
  const xpAwards: XpAward[] = []
  const appliedEventIds: string[] = []
  const processedAttemptIds: string[] = []

  let gapIndex = initial.gapIndex
  let dueAt = initial.dueAt
  let state = initial.state
  let lastDecisionId = initial.lastDecisionId
  let lastExposedAt = initial.lastExposedAt
  let lastOutcome = initial.lastOutcome
  let consecutiveInconclusive = initial.consecutiveInconclusive
  let promptQualityReview = initial.promptQualityReview
  let skippedAt = initial.skippedAt

  for (const event of orderedEvents) {
    appliedEventIds.push(event.id)

    switch (event.type) {
      case 'outcome_recorded': {
        if (processedAttemptIds.includes(event.attemptId)) {
          break
        }
        if (event.outcome === 'independent') {
          const independentEligibleAt = firstEligibleAt({
            savedAt: initial.createdAt,
            lastExposedAt,
            policy,
          })
          if (parseInstant(event.completedAt) < parseInstant(independentEligibleAt)) {
            throw new ScheduleInputError(
              `Independent outcome for ${event.attemptId} is before ${independentEligibleAt}`,
            )
          }
        }

        const result = decideNextReview({
          decisionId: event.decisionId,
          attemptId: event.attemptId,
          outcome: event.outcome,
          completedAt: event.completedAt,
          previousGapIndex: gapIndex,
          previousConsecutiveInconclusive: consecutiveInconclusive,
          policy,
        })

        decisions.push(result.decision)
        xpAwards.push(result.xpAward)
        gapIndex = result.decision.nextGapIndex
        dueAt = result.decision.nextDueAt
        lastDecisionId = result.decision.id
        lastOutcome = event.outcome
        consecutiveInconclusive = result.consecutiveInconclusive
        promptQualityReview = promptQualityReview || result.promptQualityReview
        skippedAt = null
        state = 'scheduled'
        processedAttemptIds.push(event.attemptId)
        if (parseInstant(event.completedAt) > parseInstant(lastExposedAt)) {
          lastExposedAt = event.completedAt
        }
        break
      }
      case 'review_skipped':
        skippedAt = event.skippedAt
        state = 'skipped'
        break
      case 're_exposed':
        if (parseInstant(event.exposedAt) > parseInstant(lastExposedAt)) {
          lastExposedAt = event.exposedAt
        }
        break
      case 'technical_failure':
      case 'prompt_invalidated':
        break
    }
  }

  return {
    schedule: {
      ...initial,
      policyVersion: policy.version,
      gapIndex,
      dueAt,
      state,
      lastDecisionId,
      lastExposedAt,
      lastOutcome,
      consecutiveInconclusive,
      promptQualityReview,
      skippedAt,
      appliedEventIds,
      processedAttemptIds,
    },
    decisions,
    xpAwards,
  }
}

export interface ReviewSchedulerOptions {
  readonly clock: Clock
  readonly policy?: ReviewPolicy
}

export interface ReviewStatusOptions {
  readonly timeZone: string
  readonly now?: UtcInstant
}

export interface SelectDueOptions extends ReviewStatusOptions {
  readonly mode?: 'automatic' | 'manual'
}

export interface CreateReviewItemOptions {
  readonly id: string
  readonly expressionId: string
  readonly savedAt?: UtcInstant
}

export interface DecideReviewOptions {
  readonly decisionId: string
  readonly attemptId: string
  readonly outcome: ReviewOutcome
  readonly completedAt?: UtcInstant
  readonly previousGapIndex: number
  readonly previousConsecutiveInconclusive?: number
}

export interface HintRequestOptions {
  readonly id: string
  readonly requestedAt?: UtcInstant
  readonly text: string
}

export interface SkipOptions {
  readonly skipId: string
  readonly skippedAt?: UtcInstant
  readonly timeZone: string
}

export interface ReExposureOptions {
  readonly exposureId: string
  readonly exposedAt?: UtcInstant
}

export interface ReplayReviewOptions {
  readonly id: string
  readonly expressionId: string
  readonly savedAt: UtcInstant
  readonly events?: readonly ReviewHistoryEvent[]
}

export interface ReviewScheduler {
  readonly policy: ReviewPolicy
  now(): UtcInstant
  firstEligibleAt(input: Omit<FirstEligibleInput, 'policy'>): UtcInstant
  isEligibleForReview(
    input: Omit<FirstEligibleInput, 'policy'> & { readonly now?: UtcInstant },
  ): boolean
  createInitialReviewItem(input: CreateReviewItemOptions): ReviewScheduleState
  decideNextReview(input: DecideReviewOptions): OutcomeDecisionResult
  getReviewStatus(
    schedule: Pick<ReviewScheduleState, 'dueAt' | 'lastExposedAt' | 'skippedAt'>,
    options: ReviewStatusOptions,
  ): ReviewStatus
  sortDueItems(
    items: readonly ReviewScheduleState[],
    options: SelectDueOptions,
  ): ReviewScheduleState[]
  selectNextDueItem(
    items: readonly ReviewScheduleState[],
    options: SelectDueOptions,
  ): ReviewScheduleState | null
  requestHint(sequence: readonly HintEvent[], input: HintRequestOptions): HintRequestResult
  recordSkip(schedule: ReviewScheduleState, input: SkipOptions): SkipDecisionResult
  recordReExposure(schedule: ReviewScheduleState, input: ReExposureOptions): RecordReExposureResult
  replayReviewSchedule(input: ReplayReviewOptions): ReplayedReview
}

export function createReviewScheduler(options: ReviewSchedulerOptions): ReviewScheduler {
  const policy = resolvePolicy(options.policy)
  const now = (): UtcInstant => instantFromClock(options.clock)

  return {
    policy,
    now,
    firstEligibleAt: (input) => firstEligibleAt({ ...input, policy }),
    isEligibleForReview: (input) =>
      isEligibleForReview({ ...input, now: input.now ?? now(), policy }),
    createInitialReviewItem: (input) =>
      createInitialReviewItem({ ...input, savedAt: input.savedAt ?? now(), policy }),
    decideNextReview: (input) =>
      decideNextReview({ ...input, completedAt: input.completedAt ?? now(), policy }),
    getReviewStatus: (schedule, statusOptions) =>
      getReviewStatus(schedule, { ...statusOptions, now: statusOptions.now ?? now(), policy }),
    sortDueItems: (items, dueOptions) =>
      sortDueItems(items, { ...dueOptions, now: dueOptions.now ?? now(), policy }),
    selectNextDueItem: (items, dueOptions) =>
      selectNextDueItem(items, { ...dueOptions, now: dueOptions.now ?? now(), policy }),
    requestHint: (sequence, input) =>
      requestHint(sequence, { ...input, requestedAt: input.requestedAt ?? now(), policy }),
    recordSkip: (schedule, input) =>
      recordSkip(schedule, { ...input, skippedAt: input.skippedAt ?? now(), policy }),
    recordReExposure: (schedule, input) =>
      recordReExposure(schedule, { ...input, exposedAt: input.exposedAt ?? now() }),
    replayReviewSchedule: (input) => replayReviewSchedule({ ...input, policy }),
  }
}
