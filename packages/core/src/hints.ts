import { ScheduleInputError } from './errors'
import { HINT_LEVELS, type HintLevel, type ReviewPolicy, resolvePolicy } from './policy'
import { toUtcInstant, type UtcInstant } from './time'

export interface HintEvent {
  readonly id: string
  readonly level: HintLevel
  readonly requestedAt: UtcInstant
  readonly text: string
}

export interface HintRequestInput {
  readonly id: string
  readonly requestedAt: UtcInstant
  readonly text: string
  readonly policy?: ReviewPolicy
}

export interface HintRequestResult {
  readonly hint: HintEvent
  readonly hints: readonly HintEvent[]
  readonly duplicate: boolean
}

export function nextHintLevel(sequence: readonly HintEvent[], policy?: ReviewPolicy): HintLevel {
  const resolved = resolvePolicy(policy)
  const maxLevel = Math.min(resolved.hintLevelCount, HINT_LEVELS.length)
  const currentLevel = sequence.reduce((highest, hint) => Math.max(highest, hint.level), 0)

  return Math.min(currentLevel + 1, maxLevel) as HintLevel
}

export function requestHint(
  sequence: readonly HintEvent[],
  input: HintRequestInput,
): HintRequestResult {
  if (input.id.trim().length === 0) {
    throw new ScheduleInputError('Hint id is required')
  }
  if (typeof input.text !== 'string' || input.text.trim().length === 0) {
    throw new ScheduleInputError('Hint text is required')
  }

  const existing = sequence.find((hint) => hint.id === input.id)
  if (existing) {
    return {
      hint: existing,
      hints: sequence,
      duplicate: true,
    }
  }

  const level = nextHintLevel(sequence, input.policy)
  const hint: HintEvent = Object.freeze({
    id: input.id,
    level,
    requestedAt: toUtcInstant(input.requestedAt),
    text: input.text,
  })

  return {
    hint,
    hints: [...sequence, hint],
    duplicate: false,
  }
}

export function hintsBeforeFreeze(
  hints: readonly HintEvent[],
  submittedAt: UtcInstant,
): readonly HintEvent[] {
  const submittedMilliseconds = toUtcInstant(submittedAt)
  return hints.filter((hint) => Date.parse(hint.requestedAt) <= Date.parse(submittedMilliseconds))
}
