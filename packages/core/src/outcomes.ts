import { ScheduleInputError } from './errors'
import type { HintEvent } from './hints'
import {
  assertAiJudgment,
  type AiJudgment,
  type ReviewOutcome,
  type ReviewPolicy,
  resolvePolicy,
} from './policy'
import { parseInstant, type UtcInstant } from './time'

export interface ReExposureRecord {
  readonly exposedAt: UtcInstant
}

export interface AssistanceInput {
  readonly hints?: readonly HintEvent[]
  readonly sourceOpened?: boolean
  readonly reExposureEvents?: readonly ReExposureRecord[]
  readonly submittedAt: UtcInstant
}

export function wasAssistedBeforeFreeze(input: AssistanceInput): boolean {
  if (input.sourceOpened === true) {
    return true
  }

  const submittedAt = parseInstant(input.submittedAt)

  if (input.hints?.some((hint) => parseInstant(hint.requestedAt) <= submittedAt)) {
    return true
  }

  if (input.reExposureEvents?.some((event) => parseInstant(event.exposedAt) <= submittedAt)) {
    return true
  }

  return false
}

export interface DeriveOutcomeInput {
  readonly judgment: AiJudgment
  readonly confidence: number
  readonly assistedBeforeFreeze: boolean
  readonly policy?: ReviewPolicy
}

export function deriveOutcome(input: DeriveOutcomeInput): ReviewOutcome {
  assertAiJudgment(input.judgment)

  if (
    typeof input.confidence !== 'number' ||
    !Number.isFinite(input.confidence) ||
    input.confidence < 0 ||
    input.confidence > 1
  ) {
    throw new ScheduleInputError('Judgment confidence must be a finite number between 0 and 1')
  }

  const policy = resolvePolicy(input.policy)

  if (input.confidence < policy.confidenceThreshold) {
    return 'inconclusive'
  }

  switch (input.judgment) {
    case 'appropriate_target':
      return input.assistedBeforeFreeze ? 'assisted' : 'independent'
    case 'inappropriate_target':
    case 'no_recall':
      return 'clear_miss'
    case 'valid_alternative':
      return 'valid_alternative'
    case 'unclear':
      return 'inconclusive'
  }
}
