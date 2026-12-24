import type { LocalDataContext } from '../context'
import { LocalStorageNotFoundError, runStorageOperation } from '../errors'
import { normalizeSurface } from '../text'
import type {
  ExpressionOrigin,
  ExpressionRecord,
  ExpressionStatus,
  SourceAnchor,
  Uuid,
} from '../types'
import {
  assertNonEmptyString,
  assertOneOf,
  assertOptionalStringOrNull,
  assertStringList,
  normalizeSourceAnchor,
} from '../validation'

export const EXPRESSION_ORIGINS = ['manual', 'ai_suggestion'] as const
export const EXPRESSION_STATUSES = [
  'active',
  'paused',
  'archived',
  'prompt_quality_review',
] as const

export interface CreateExpressionInput {
  id?: Uuid
  surface: string
  normalized?: string
  sense: string
  plainMeaning: string
  examples?: string[]
  zhHelp?: string | null
  sourceId: Uuid
  sourceSentence: string
  anchor: SourceAnchor
  origin?: ExpressionOrigin
  status?: ExpressionStatus
}

export interface UpdateExpressionInput {
  surface?: string
  normalized?: string
  sense?: string
  plainMeaning?: string
  examples?: string[]
  zhHelp?: string | null
  sourceId?: Uuid
  sourceSentence?: string
  anchor?: SourceAnchor
  origin?: ExpressionOrigin
  status?: ExpressionStatus
}

export interface ListExpressionsFilter {
  sourceId?: Uuid
  status?: ExpressionStatus
}

export interface ExpressionsRepository {
  createExpression(input: CreateExpressionInput): Promise<ExpressionRecord>
  getExpression(id: Uuid): Promise<ExpressionRecord | undefined>
  listExpressions(filter?: ListExpressionsFilter): Promise<ExpressionRecord[]>
  updateExpression(id: Uuid, patch: UpdateExpressionInput): Promise<ExpressionRecord>
  deleteExpression(id: Uuid): Promise<void>
}

function normalizeExamples(value: unknown): string[] {
  assertStringList(value, 'examples')
  return [...value]
}

export function createExpressionsRepository(ctx: LocalDataContext): ExpressionsRepository {
  const { db, now, newId } = ctx

  return {
    async createExpression(input) {
      const timestamp = now()
      assertNonEmptyString(input.surface, 'surface')
      if (input.normalized !== undefined) {
        assertNonEmptyString(input.normalized, 'normalized')
      }
      assertNonEmptyString(input.sense, 'sense')
      assertNonEmptyString(input.plainMeaning, 'plainMeaning')
      const examples = input.examples === undefined ? [] : normalizeExamples(input.examples)
      assertOptionalStringOrNull(input.zhHelp, 'zhHelp')
      assertNonEmptyString(input.sourceId, 'sourceId')
      assertNonEmptyString(input.sourceSentence, 'sourceSentence')
      const anchor = normalizeSourceAnchor(input.anchor)
      const origin = input.origin ?? 'manual'
      assertOneOf(origin, EXPRESSION_ORIGINS, 'origin')
      const status = input.status ?? 'active'
      assertOneOf(status, EXPRESSION_STATUSES, 'status')

      const record: ExpressionRecord = {
        id: input.id ?? newId(),
        surface: input.surface,
        normalized: input.normalized ?? normalizeSurface(input.surface),
        sense: input.sense,
        plainMeaning: input.plainMeaning,
        examples,
        zhHelp: input.zhHelp ?? null,
        sourceId: input.sourceId,
        sourceSentence: input.sourceSentence,
        anchor,
        origin,
        status,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.sources, db.expressions], async () => {
          const source = await db.sources.get(record.sourceId)
          if (!source) {
            throw new LocalStorageNotFoundError('Source not found.')
          }
          await db.expressions.add(record)
          return record
        }),
      )
    },

    async getExpression(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'expression id')
        return db.expressions.get(id)
      })
    },

    async listExpressions(filter = {}) {
      return runStorageOperation(async () => {
        if (filter.sourceId !== undefined) assertNonEmptyString(filter.sourceId, 'sourceId')
        if (filter.status !== undefined) {
          assertOneOf(filter.status, EXPRESSION_STATUSES, 'status')
        }
        let records: ExpressionRecord[]
        if (filter.sourceId !== undefined) {
          records = await db.expressions.where('sourceId').equals(filter.sourceId).toArray()
        } else if (filter.status !== undefined) {
          records = await db.expressions.where('status').equals(filter.status).toArray()
        } else {
          records = await db.expressions.toArray()
        }
        if (filter.sourceId !== undefined && filter.status !== undefined) {
          records = records.filter((record) => record.status === filter.status)
        }
        return records.sort(
          (left, right) =>
            right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id),
        )
      })
    },

    async updateExpression(id, patch) {
      assertNonEmptyString(id, 'expression id')
      if (patch.surface !== undefined) assertNonEmptyString(patch.surface, 'surface')
      if (patch.normalized !== undefined) {
        assertNonEmptyString(patch.normalized, 'normalized')
      }
      if (patch.sense !== undefined) assertNonEmptyString(patch.sense, 'sense')
      if (patch.plainMeaning !== undefined) {
        assertNonEmptyString(patch.plainMeaning, 'plainMeaning')
      }
      if (patch.examples !== undefined) normalizeExamples(patch.examples)
      assertOptionalStringOrNull(patch.zhHelp, 'zhHelp')
      if (patch.sourceId !== undefined) assertNonEmptyString(patch.sourceId, 'sourceId')
      if (patch.sourceSentence !== undefined) {
        assertNonEmptyString(patch.sourceSentence, 'sourceSentence')
      }
      if (patch.anchor !== undefined) normalizeSourceAnchor(patch.anchor)
      if (patch.origin !== undefined) assertOneOf(patch.origin, EXPRESSION_ORIGINS, 'origin')
      if (patch.status !== undefined) {
        assertOneOf(patch.status, EXPRESSION_STATUSES, 'status')
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.sources, db.expressions], async () => {
          const existing = await db.expressions.get(id)
          if (!existing) {
            throw new LocalStorageNotFoundError('Expression not found.')
          }
          if (patch.sourceId !== undefined && patch.sourceId !== existing.sourceId) {
            const source = await db.sources.get(patch.sourceId)
            if (!source) throw new LocalStorageNotFoundError('Source not found.')
          }

          const timestamp = now()
          const surface = patch.surface ?? existing.surface
          const updated: ExpressionRecord = {
            ...existing,
            surface,
            normalized:
              patch.normalized ??
              (patch.surface !== undefined ? normalizeSurface(surface) : existing.normalized),
            sense: patch.sense ?? existing.sense,
            plainMeaning: patch.plainMeaning ?? existing.plainMeaning,
            examples:
              patch.examples === undefined ? existing.examples : normalizeExamples(patch.examples),
            zhHelp: patch.zhHelp === undefined ? existing.zhHelp : patch.zhHelp,
            sourceId: patch.sourceId ?? existing.sourceId,
            sourceSentence: patch.sourceSentence ?? existing.sourceSentence,
            anchor:
              patch.anchor === undefined ? existing.anchor : normalizeSourceAnchor(patch.anchor),
            origin: patch.origin ?? existing.origin,
            status: patch.status ?? existing.status,
            updatedAt: timestamp,
          }
          await db.expressions.put(updated)
          return updated
        }),
      )
    },

    async deleteExpression(id) {
      assertNonEmptyString(id, 'expression id')
      return runStorageOperation(() =>
        db.transaction('rw', db.expressions, async () => {
          await db.expressions.delete(id)
        }),
      )
    },
  }
}
