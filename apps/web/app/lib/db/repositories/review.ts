import type { LocalDataContext } from '../context'
import {
  LocalStorageConflictError,
  LocalStorageNotFoundError,
  LocalStorageValidationError,
  runStorageOperation,
} from '../errors'
import type {
  AttemptRecord,
  AttemptStatus,
  DecisionRecord,
  DraftRecord,
  HintEvent,
  JudgmentRawOutcome,
  JudgmentRecord,
  RecallOutcome,
  ReviewItemRecord,
  ReviewItemState,
  ScenarioLeakCheck,
  ScenarioRecord,
  Uuid,
  XpEventRecord,
} from '../types'
import {
  assertBoolean,
  assertFiniteInteger,
  assertNonEmptyString,
  assertOneOf,
  assertOptionalStringOrNull,
  assertString,
  assertStringList,
  normalizeIsoTimestamp,
} from '../validation'

export const REVIEW_ITEM_STATES = [
  'scheduled',
  'due',
  'drafting',
  'evaluating',
  'completed',
  'failed',
  'skipped',
  'invalidated',
  'paused',
  'archived',
] as const

export const ATTEMPT_STATUSES = ['judging', 'judged', 'failed', 'invalid'] as const

export const JUDGMENT_OUTCOMES = [
  'appropriate_target',
  'inappropriate_target',
  'valid_alternative',
  'unclear',
  'no_recall',
] as const

export const RECALL_OUTCOMES = [
  'independent',
  'assisted',
  'clear_miss',
  'valid_alternative',
  'inconclusive',
] as const

export interface CreateScenarioInput {
  id?: Uuid
  expressionId: Uuid
  situation: string
  question: string
  sampleAnswer: string
  suggestedLength: number
  promptVersion: string
  leakCheck?: ScenarioLeakCheck
}

export interface CreateReviewItemInput {
  id?: Uuid
  expressionId: Uuid
  policyVersion: string
  gapIndex: number
  dueAt: string
  state?: ReviewItemState
  lastDecisionId?: Uuid | null
  createdAt?: string
}

export interface UpdateReviewItemInput {
  policyVersion?: string
  gapIndex?: number
  dueAt?: string
  state?: ReviewItemState
  lastDecisionId?: Uuid | null
}

export interface ListReviewItemsFilter {
  expressionId?: Uuid
  state?: ReviewItemState
  dueBefore?: string
}

export interface SaveDraftInput {
  id?: Uuid
  reviewItemId: Uuid
  scenarioId: Uuid
  text: string
  hintSequence?: HintEvent[]
  sourceOpened?: boolean
}

export interface CreateJudgmentInput {
  id?: Uuid
  attemptId: Uuid
  rawOutcome: JudgmentRawOutcome
  outcome?: JudgmentRawOutcome
  quotedSpan: string
  reason: string
  confidence: number
  provider: string
  model: string
  promptVersion: string
  createdAt?: string
}

export interface CreateDecisionInput {
  id?: Uuid
  attemptId: Uuid
  policyVersion: string
  previousGapIndex: number
  nextGapIndex: number
  nextDueAt: string
  reasonCode: string
  reasonText: string
  outcome?: RecallOutcome
  createdAt?: string
}

export interface AwardXpInput {
  id?: Uuid
  attemptId: Uuid
  amount: number
  reason: string
  createdAt?: string
}

export interface ReviewRepository {
  createScenario(input: CreateScenarioInput): Promise<ScenarioRecord>
  getScenario(id: Uuid): Promise<ScenarioRecord | undefined>
  listScenarios(expressionId?: Uuid): Promise<ScenarioRecord[]>
  createReviewItem(input: CreateReviewItemInput): Promise<ReviewItemRecord>
  getReviewItem(id: Uuid): Promise<ReviewItemRecord | undefined>
  listReviewItems(filter?: ListReviewItemsFilter): Promise<ReviewItemRecord[]>
  updateReviewItem(id: Uuid, patch: UpdateReviewItemInput): Promise<ReviewItemRecord>
  deleteReviewItem(id: Uuid): Promise<void>
  saveDraft(input: SaveDraftInput): Promise<DraftRecord>
  getDraft(id: Uuid): Promise<DraftRecord | undefined>
  listDrafts(reviewItemId?: Uuid): Promise<DraftRecord[]>
  deleteDraft(id: Uuid): Promise<void>
  submitAttempt(draftId: Uuid, options?: { submittedAt?: string }): Promise<AttemptRecord>
  getAttempt(id: Uuid): Promise<AttemptRecord | undefined>
  listAttempts(filter?: { reviewItemId?: Uuid; status?: AttemptStatus }): Promise<AttemptRecord[]>
  updateAttemptStatus(id: Uuid, status: AttemptStatus): Promise<AttemptRecord>
  addJudgment(input: CreateJudgmentInput): Promise<JudgmentRecord>
  listJudgments(attemptId: Uuid): Promise<JudgmentRecord[]>
  addDecision(input: CreateDecisionInput): Promise<DecisionRecord>
  listDecisions(attemptId: Uuid): Promise<DecisionRecord[]>
  awardXp(input: AwardXpInput): Promise<XpEventRecord>
  getXpEvent(attemptId: Uuid): Promise<XpEventRecord | undefined>
  listXpEvents(): Promise<XpEventRecord[]>
}

function normalizeLeakCheck(value: unknown, fallbackCheckedAt: string): ScenarioLeakCheck {
  if (value === undefined) {
    return { status: 'accepted', reasons: [], checkedAt: fallbackCheckedAt, fingerprint: null }
  }
  if (typeof value !== 'object' || value === null) {
    throw new LocalStorageValidationError('leakCheck must be an object.')
  }
  const input = value as Partial<ScenarioLeakCheck>
  assertOneOf(input.status, ['accepted', 'rejected'] as const, 'leakCheck.status')
  assertStringList(input.reasons, 'leakCheck.reasons')
  const checkedAt = normalizeIsoTimestamp(input.checkedAt, 'leakCheck.checkedAt')
  assertOptionalStringOrNull(input.fingerprint, 'leakCheck.fingerprint')
  return {
    status: input.status,
    reasons: [...input.reasons],
    checkedAt,
    fingerprint: input.fingerprint ?? null,
  }
}

function normalizeHintSequence(value: unknown): HintEvent[] {
  if (!Array.isArray(value)) {
    throw new LocalStorageValidationError('hintSequence must be a list of hints.')
  }
  return value.map((entry, index) => {
    if (typeof entry !== 'object' || entry === null) {
      throw new LocalStorageValidationError(`hintSequence[${index}] must be a hint record.`)
    }
    const hint = entry as Partial<HintEvent>
    assertNonEmptyString(hint.id, `hintSequence[${index}].id`)
    if (hint.level !== 1 && hint.level !== 2 && hint.level !== 3) {
      throw new LocalStorageValidationError(`hintSequence[${index}].level must be one of: 1, 2, 3.`)
    }
    assertString(hint.text, `hintSequence[${index}].text`)
    return {
      id: hint.id,
      level: hint.level,
      requestedAt: normalizeIsoTimestamp(hint.requestedAt, `hintSequence[${index}].requestedAt`),
      text: hint.text,
    }
  })
}

function cloneHints(hints: HintEvent[]): HintEvent[] {
  return hints.map((hint) => ({ ...hint }))
}

function validateScenarioInput(input: CreateScenarioInput): void {
  assertNonEmptyString(input.expressionId, 'expressionId')
  assertNonEmptyString(input.situation, 'situation')
  assertNonEmptyString(input.question, 'question')
  assertString(input.sampleAnswer, 'sampleAnswer')
  assertFiniteInteger(input.suggestedLength, 'suggestedLength', { min: 1 })
  assertNonEmptyString(input.promptVersion, 'promptVersion')
}

function validateReviewItemInput(input: CreateReviewItemInput): void {
  assertNonEmptyString(input.expressionId, 'expressionId')
  assertNonEmptyString(input.policyVersion, 'policyVersion')
  assertFiniteInteger(input.gapIndex, 'gapIndex', { min: 0 })
  assertOptionalStringOrNull(input.lastDecisionId, 'lastDecisionId')
  if (input.state !== undefined) assertOneOf(input.state, REVIEW_ITEM_STATES, 'state')
}

export function createReviewRepository(ctx: LocalDataContext): ReviewRepository {
  const { db, now, newId } = ctx

  return {
    async createScenario(input) {
      const timestamp = now()
      validateScenarioInput(input)
      const leakCheck = normalizeLeakCheck(input.leakCheck, timestamp)
      const record: ScenarioRecord = {
        id: input.id ?? newId(),
        expressionId: input.expressionId,
        situation: input.situation,
        question: input.question,
        sampleAnswer: input.sampleAnswer,
        suggestedLength: input.suggestedLength,
        promptVersion: input.promptVersion,
        leakCheck,
        createdAt: timestamp,
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.expressions, db.scenarios], async () => {
          const expression = await db.expressions.get(record.expressionId)
          if (!expression) throw new LocalStorageNotFoundError('Expression not found.')
          await db.scenarios.add(record)
          return record
        }),
      )
    },

    async getScenario(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'scenario id')
        return db.scenarios.get(id)
      })
    },

    async listScenarios(expressionId) {
      return runStorageOperation(async () => {
        if (expressionId !== undefined) {
          assertNonEmptyString(expressionId, 'expressionId')
        }
        const records =
          expressionId === undefined
            ? await db.scenarios.toArray()
            : await db.scenarios.where('expressionId').equals(expressionId).toArray()
        return records.sort(
          (left, right) =>
            right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id),
        )
      })
    },

    async createReviewItem(input) {
      const timestamp = now()
      validateReviewItemInput(input)
      const state = input.state ?? 'scheduled'
      assertOneOf(state, REVIEW_ITEM_STATES, 'state')
      const record: ReviewItemRecord = {
        id: input.id ?? newId(),
        expressionId: input.expressionId,
        policyVersion: input.policyVersion,
        gapIndex: input.gapIndex,
        dueAt: normalizeIsoTimestamp(input.dueAt, 'dueAt'),
        state,
        lastDecisionId: input.lastDecisionId ?? null,
        createdAt:
          input.createdAt === undefined
            ? timestamp
            : normalizeIsoTimestamp(input.createdAt, 'createdAt'),
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.expressions, db.reviewItems], async () => {
          const expression = await db.expressions.get(record.expressionId)
          if (!expression) throw new LocalStorageNotFoundError('Expression not found.')
          await db.reviewItems.add(record)
          return record
        }),
      )
    },

    async getReviewItem(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'reviewItem id')
        return db.reviewItems.get(id)
      })
    },

    async listReviewItems(filter = {}) {
      return runStorageOperation(async () => {
        if (filter.expressionId !== undefined) {
          assertNonEmptyString(filter.expressionId, 'expressionId')
        }
        if (filter.state !== undefined) {
          assertOneOf(filter.state, REVIEW_ITEM_STATES, 'state')
        }
        const dueBefore =
          filter.dueBefore === undefined
            ? undefined
            : normalizeIsoTimestamp(filter.dueBefore, 'dueBefore')

        let records: ReviewItemRecord[]
        if (filter.state !== undefined) {
          records = await db.reviewItems.where('state').equals(filter.state).toArray()
        } else if (filter.expressionId !== undefined) {
          records = await db.reviewItems.where('expressionId').equals(filter.expressionId).toArray()
        } else {
          records = await db.reviewItems.toArray()
        }

        return records
          .filter(
            (record) =>
              (filter.expressionId === undefined || record.expressionId === filter.expressionId) &&
              (dueBefore === undefined || record.dueAt <= dueBefore),
          )
          .sort(
            (left, right) =>
              left.dueAt.localeCompare(right.dueAt) ||
              left.createdAt.localeCompare(right.createdAt) ||
              left.id.localeCompare(right.id),
          )
      })
    },

    async updateReviewItem(id, patch) {
      assertNonEmptyString(id, 'review item id')
      if (patch.policyVersion !== undefined) {
        assertNonEmptyString(patch.policyVersion, 'policyVersion')
      }
      if (patch.gapIndex !== undefined) {
        assertFiniteInteger(patch.gapIndex, 'gapIndex', { min: 0 })
      }
      if (patch.dueAt !== undefined) normalizeIsoTimestamp(patch.dueAt, 'dueAt')
      if (patch.state !== undefined) assertOneOf(patch.state, REVIEW_ITEM_STATES, 'state')
      assertOptionalStringOrNull(patch.lastDecisionId, 'lastDecisionId')

      return runStorageOperation(() =>
        db.transaction('rw', db.reviewItems, async () => {
          const existing = await db.reviewItems.get(id)
          if (!existing) throw new LocalStorageNotFoundError('Review item not found.')
          const updated: ReviewItemRecord = {
            ...existing,
            policyVersion: patch.policyVersion ?? existing.policyVersion,
            gapIndex: patch.gapIndex ?? existing.gapIndex,
            dueAt:
              patch.dueAt === undefined
                ? existing.dueAt
                : normalizeIsoTimestamp(patch.dueAt, 'dueAt'),
            state: patch.state ?? existing.state,
            lastDecisionId:
              patch.lastDecisionId === undefined ? existing.lastDecisionId : patch.lastDecisionId,
          }
          await db.reviewItems.put(updated)
          return updated
        }),
      )
    },

    async deleteReviewItem(id) {
      assertNonEmptyString(id, 'review item id')
      return runStorageOperation(() =>
        db.transaction('rw', db.reviewItems, async () => {
          await db.reviewItems.delete(id)
        }),
      )
    },

    async saveDraft(input) {
      assertNonEmptyString(input.reviewItemId, 'reviewItemId')
      assertNonEmptyString(input.scenarioId, 'scenarioId')
      assertString(input.text, 'text')
      if (input.hintSequence !== undefined) normalizeHintSequence(input.hintSequence)
      if (input.sourceOpened !== undefined) assertBoolean(input.sourceOpened, 'sourceOpened')

      return runStorageOperation(() =>
        db.transaction('rw', db.drafts, async () => {
          const existing = input.id === undefined ? undefined : await db.drafts.get(input.id)
          if (
            existing &&
            (existing.reviewItemId !== input.reviewItemId ||
              existing.scenarioId !== input.scenarioId)
          ) {
            throw new LocalStorageConflictError(
              'This draft belongs to a different review item or scenario.',
            )
          }
          const timestamp = now()
          const record: DraftRecord = {
            id: existing?.id ?? input.id ?? newId(),
            reviewItemId: input.reviewItemId,
            scenarioId: input.scenarioId,
            text: input.text,
            hintSequence:
              input.hintSequence === undefined
                ? cloneHints(existing?.hintSequence ?? [])
                : normalizeHintSequence(input.hintSequence),
            sourceOpened: input.sourceOpened ?? existing?.sourceOpened ?? false,
            createdAt: existing?.createdAt ?? timestamp,
            updatedAt: timestamp,
          }
          await db.drafts.put(record)
          return record
        }),
      )
    },

    async getDraft(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'draft id')
        return db.drafts.get(id)
      })
    },

    async listDrafts(reviewItemId) {
      return runStorageOperation(async () => {
        if (reviewItemId !== undefined) {
          assertNonEmptyString(reviewItemId, 'reviewItemId')
        }
        const records =
          reviewItemId === undefined
            ? await db.drafts.toArray()
            : await db.drafts.where('reviewItemId').equals(reviewItemId).toArray()
        return records.sort(
          (left, right) =>
            right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
        )
      })
    },

    async deleteDraft(id) {
      assertNonEmptyString(id, 'draft id')
      return runStorageOperation(() =>
        db.transaction('rw', db.drafts, async () => {
          await db.drafts.delete(id)
        }),
      )
    },

    async submitAttempt(draftId, options = {}) {
      assertNonEmptyString(draftId, 'draft id')
      const submittedAt =
        options.submittedAt === undefined
          ? now()
          : normalizeIsoTimestamp(options.submittedAt, 'submittedAt')

      return runStorageOperation(() =>
        db.transaction('rw', [db.drafts, db.scenarios, db.reviewItems, db.attempts], async () => {
          const draft = await db.drafts.get(draftId)
          if (!draft) throw new LocalStorageNotFoundError('Draft not found.')
          if (draft.text.trim().length === 0) {
            throw new LocalStorageValidationError('Cannot submit an empty draft.')
          }
          if (!draft.scenarioId) {
            throw new LocalStorageValidationError('Cannot submit without a scenario.')
          }
          const scenario = await db.scenarios.get(draft.scenarioId)
          if (!scenario) {
            throw new LocalStorageValidationError('Cannot submit without an existing scenario.')
          }
          const reviewItem = await db.reviewItems.get(draft.reviewItemId)
          if (!reviewItem) {
            throw new LocalStorageValidationError('Cannot submit without an existing review item.')
          }

          const existing = await db.attempts.get(draft.id)
          if (existing) {
            if (existing.status === 'judging' || existing.status === 'judged') {
              return existing
            }
            if (existing.status === 'invalid') {
              throw new LocalStorageConflictError(
                'This attempt is invalid. Start a new review scenario.',
              )
            }
            const retried: AttemptRecord = {
              ...existing,
              reviewItemId: draft.reviewItemId,
              scenarioId: draft.scenarioId,
              draft: draft.text,
              hintSequence: cloneHints(draft.hintSequence),
              sourceOpened: draft.sourceOpened,
              submittedAt,
              status: 'judging',
            }
            await db.attempts.put(retried)
            return retried
          }

          const attempt: AttemptRecord = {
            id: draft.id,
            reviewItemId: draft.reviewItemId,
            scenarioId: draft.scenarioId,
            draft: draft.text,
            hintSequence: cloneHints(draft.hintSequence),
            sourceOpened: draft.sourceOpened,
            submittedAt,
            status: 'judging',
          }
          await db.attempts.add(attempt)
          return attempt
        }),
      )
    },

    async getAttempt(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'attempt id')
        return db.attempts.get(id)
      })
    },

    async listAttempts(filter = {}) {
      return runStorageOperation(async () => {
        if (filter.reviewItemId !== undefined) {
          assertNonEmptyString(filter.reviewItemId, 'reviewItemId')
        }
        if (filter.status !== undefined) {
          assertOneOf(filter.status, ATTEMPT_STATUSES, 'status')
        }
        const records =
          filter.reviewItemId !== undefined
            ? await db.attempts.where('reviewItemId').equals(filter.reviewItemId).toArray()
            : await db.attempts.toArray()
        return records
          .filter((record) => filter.status === undefined || record.status === filter.status)
          .sort(
            (left, right) =>
              right.submittedAt.localeCompare(left.submittedAt) || right.id.localeCompare(left.id),
          )
      })
    },

    async updateAttemptStatus(id, status) {
      assertNonEmptyString(id, 'attempt id')
      assertOneOf(status, ATTEMPT_STATUSES, 'status')
      return runStorageOperation(() =>
        db.transaction('rw', db.attempts, async () => {
          const existing = await db.attempts.get(id)
          if (!existing) throw new LocalStorageNotFoundError('Attempt not found.')
          if (existing.status === status) return existing
          const allowed =
            existing.status === 'judging' &&
            (status === 'judged' || status === 'failed' || status === 'invalid')
          if (!allowed) {
            throw new LocalStorageConflictError(
              `Attempt cannot move from ${existing.status} to ${status}.`,
            )
          }
          const updated: AttemptRecord = { ...existing, status }
          await db.attempts.put(updated)
          return updated
        }),
      )
    },

    async addJudgment(input) {
      const timestamp = now()
      assertNonEmptyString(input.attemptId, 'attemptId')
      assertOneOf(input.rawOutcome, JUDGMENT_OUTCOMES, 'rawOutcome')
      const outcome = input.outcome ?? input.rawOutcome
      assertOneOf(outcome, JUDGMENT_OUTCOMES, 'outcome')
      assertString(input.quotedSpan, 'quotedSpan')
      assertString(input.reason, 'reason')
      if (
        typeof input.confidence !== 'number' ||
        !Number.isFinite(input.confidence) ||
        input.confidence < 0 ||
        input.confidence > 1
      ) {
        throw new LocalStorageValidationError('confidence must be between 0 and 1.')
      }
      assertNonEmptyString(input.provider, 'provider')
      assertNonEmptyString(input.model, 'model')
      assertNonEmptyString(input.promptVersion, 'promptVersion')

      const record: JudgmentRecord = {
        id: input.id ?? newId(),
        attemptId: input.attemptId,
        rawOutcome: input.rawOutcome,
        outcome,
        quotedSpan: input.quotedSpan,
        reason: input.reason,
        confidence: input.confidence,
        provider: input.provider,
        model: input.model,
        promptVersion: input.promptVersion,
        createdAt:
          input.createdAt === undefined
            ? timestamp
            : normalizeIsoTimestamp(input.createdAt, 'createdAt'),
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.attempts, db.judgments], async () => {
          const attempt = await db.attempts.get(record.attemptId)
          if (!attempt) throw new LocalStorageNotFoundError('Attempt not found.')
          await db.judgments.add(record)
          return record
        }),
      )
    },

    async listJudgments(attemptId) {
      assertNonEmptyString(attemptId, 'attemptId')
      return runStorageOperation(async () => {
        const records = await db.judgments.where('attemptId').equals(attemptId).toArray()
        return records.sort(
          (left, right) =>
            left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
        )
      })
    },

    async addDecision(input) {
      const timestamp = now()
      assertNonEmptyString(input.attemptId, 'attemptId')
      assertNonEmptyString(input.policyVersion, 'policyVersion')
      assertFiniteInteger(input.previousGapIndex, 'previousGapIndex', { min: 0 })
      assertFiniteInteger(input.nextGapIndex, 'nextGapIndex', { min: 0 })
      assertNonEmptyString(input.reasonCode, 'reasonCode')
      assertString(input.reasonText, 'reasonText')
      if (input.outcome !== undefined) {
        assertOneOf(input.outcome, RECALL_OUTCOMES, 'outcome')
      }

      const record: DecisionRecord = {
        id: input.id ?? newId(),
        attemptId: input.attemptId,
        policyVersion: input.policyVersion,
        previousGapIndex: input.previousGapIndex,
        nextGapIndex: input.nextGapIndex,
        nextDueAt: normalizeIsoTimestamp(input.nextDueAt, 'nextDueAt'),
        reasonCode: input.reasonCode,
        reasonText: input.reasonText,
        ...(input.outcome === undefined ? {} : { outcome: input.outcome }),
        createdAt:
          input.createdAt === undefined
            ? timestamp
            : normalizeIsoTimestamp(input.createdAt, 'createdAt'),
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.attempts, db.decisions], async () => {
          const attempt = await db.attempts.get(record.attemptId)
          if (!attempt) throw new LocalStorageNotFoundError('Attempt not found.')
          await db.decisions.add(record)
          return record
        }),
      )
    },

    async listDecisions(attemptId) {
      assertNonEmptyString(attemptId, 'attemptId')
      return runStorageOperation(async () => {
        const records = await db.decisions.where('attemptId').equals(attemptId).toArray()
        return records.sort(
          (left, right) =>
            left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
        )
      })
    },

    async awardXp(input) {
      const timestamp = now()
      assertNonEmptyString(input.attemptId, 'attemptId')
      if (typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount < 0) {
        throw new LocalStorageValidationError('amount must be a non-negative number.')
      }
      assertNonEmptyString(input.reason, 'reason')
      const createdAt =
        input.createdAt === undefined
          ? timestamp
          : normalizeIsoTimestamp(input.createdAt, 'createdAt')

      return runStorageOperation(() =>
        db.transaction('rw', [db.attempts, db.xpEvents], async () => {
          const attempt = await db.attempts.get(input.attemptId)
          if (!attempt) throw new LocalStorageNotFoundError('Attempt not found.')
          const existing = await db.xpEvents.where('attemptId').equals(input.attemptId).first()
          if (existing) return existing

          const record: XpEventRecord = {
            id: input.id ?? newId(),
            attemptId: input.attemptId,
            amount: input.amount,
            reason: input.reason,
            createdAt,
          }
          await db.xpEvents.add(record)
          return record
        }),
      )
    },

    async getXpEvent(attemptId) {
      assertNonEmptyString(attemptId, 'attemptId')
      return runStorageOperation(() => db.xpEvents.where('attemptId').equals(attemptId).first())
    },

    async listXpEvents() {
      return runStorageOperation(async () => {
        const records = await db.xpEvents.toArray()
        return records.sort(
          (left, right) =>
            left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
        )
      })
    },
  }
}
