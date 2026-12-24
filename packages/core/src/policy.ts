import { ScheduleInputError } from './errors'

export const POLICY_VERSION = 'policy.v1' as const

export const REVIEW_OUTCOMES = [
  'independent',
  'assisted',
  'clear_miss',
  'valid_alternative',
  'inconclusive',
] as const

export type ReviewOutcome = (typeof REVIEW_OUTCOMES)[number]

export const AI_JUDGMENTS = [
  'appropriate_target',
  'inappropriate_target',
  'valid_alternative',
  'unclear',
  'no_recall',
] as const

export type AiJudgment = (typeof AI_JUDGMENTS)[number]

export const HINT_LEVELS = [1, 2, 3] as const

export type HintLevel = (typeof HINT_LEVELS)[number]

export const COMPLETION_XP_REASON = 'review_completed' as const

export const EXPLICIT_NO_RECALL_OUTCOME = 'clear_miss' as const

export const REVIEW_REASONS = {
  initial: {
    code: 'first_delayed_review',
    text: 'First delayed review',
  },
  independent: {
    code: 'independent_use',
    text: 'You used the expression independently; wait longer',
  },
  assisted: {
    code: 'assisted_use',
    text: 'You used help; retry unaided sooner',
  },
  clearMiss: {
    code: 'clear_miss',
    text: 'Rebuild from the first gap',
  },
  validAlternative: {
    code: 'valid_alternative',
    text: 'Recall unresolved; no penalty',
  },
  inconclusive: {
    code: 'inconclusive',
    text: 'Recall unresolved; no penalty',
  },
  skipped: {
    code: 'skipped',
    text: 'Keep available; retry when ready',
  },
  technicalFailure: {
    code: 'technical_failure',
    text: 'Keep available; retry when ready',
  },
  invalidatedPrompt: {
    code: 'invalidated_prompt',
    text: 'Prompt invalidated; schedule unchanged',
  },
} as const

export type ReviewReason = (typeof REVIEW_REASONS)[keyof typeof REVIEW_REASONS]

export type ReviewReasonCode = ReviewReason['code']

export interface ReviewPolicy {
  readonly version: string
  readonly gapLadderDays: readonly number[]
  readonly minimumDelayHours: number
  readonly inconclusiveRetryDays: number
  readonly promptQualityReviewThreshold: number
  readonly confidenceThreshold: number
  readonly hintLevelCount: number
  readonly xpPerCompletedOutcome: number
}

export const POLICY_V1: ReviewPolicy = Object.freeze({
  version: POLICY_VERSION,
  gapLadderDays: Object.freeze([1, 3, 7, 14, 30]),
  minimumDelayHours: 24,
  inconclusiveRetryDays: 1,
  promptQualityReviewThreshold: 2,
  confidenceThreshold: 0.7,
  hintLevelCount: HINT_LEVELS.length,
  xpPerCompletedOutcome: 10,
})

export function resolvePolicy(policy: ReviewPolicy | undefined): ReviewPolicy {
  const resolved = policy ?? POLICY_V1

  if (resolved.version.trim().length === 0) {
    throw new ScheduleInputError('Policy version is required')
  }
  if (resolved.gapLadderDays.length === 0) {
    throw new ScheduleInputError('Policy gap ladder must not be empty')
  }
  if (resolved.gapLadderDays.some((days) => !Number.isFinite(days) || days <= 0)) {
    throw new ScheduleInputError('Policy gap days must be positive numbers')
  }
  if (!Number.isFinite(resolved.minimumDelayHours) || resolved.minimumDelayHours <= 0) {
    throw new ScheduleInputError('Policy minimum delay must be positive')
  }
  if (!Number.isFinite(resolved.inconclusiveRetryDays) || resolved.inconclusiveRetryDays <= 0) {
    throw new ScheduleInputError('Policy inconclusive retry interval must be positive')
  }
  if (
    !Number.isInteger(resolved.promptQualityReviewThreshold) ||
    resolved.promptQualityReviewThreshold < 1
  ) {
    throw new ScheduleInputError('Policy prompt-quality threshold must be a positive integer')
  }
  if (
    !Number.isFinite(resolved.confidenceThreshold) ||
    resolved.confidenceThreshold < 0 ||
    resolved.confidenceThreshold > 1
  ) {
    throw new ScheduleInputError('Policy confidence threshold must be between 0 and 1')
  }
  if (
    !Number.isInteger(resolved.hintLevelCount) ||
    resolved.hintLevelCount < 1 ||
    resolved.hintLevelCount > HINT_LEVELS.length
  ) {
    throw new ScheduleInputError('Policy hint level count is out of range')
  }
  if (!Number.isFinite(resolved.xpPerCompletedOutcome) || resolved.xpPerCompletedOutcome < 0) {
    throw new ScheduleInputError('Policy XP amount must be non-negative')
  }

  return resolved
}

export function assertReviewOutcome(outcome: ReviewOutcome): asserts outcome is ReviewOutcome {
  if (!(REVIEW_OUTCOMES as readonly string[]).includes(outcome)) {
    throw new ScheduleInputError(`Unknown review outcome: ${String(outcome)}`)
  }
}

export function assertAiJudgment(judgment: AiJudgment): asserts judgment is AiJudgment {
  if (!(AI_JUDGMENTS as readonly string[]).includes(judgment)) {
    throw new ScheduleInputError(`Unknown AI judgment: ${String(judgment)}`)
  }
}
