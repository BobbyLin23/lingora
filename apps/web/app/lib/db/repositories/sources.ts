import type { LocalDataContext } from '../context'
import {
  LocalStorageNotFoundError,
  LocalStorageValidationError,
  runStorageOperation,
} from '../errors'
import { sha256Hex } from '../text'
import type { ReadingPosition, SourceKind, SourceRecord, Uuid } from '../types'
import {
  assertNonEmptyString,
  assertOneOf,
  assertString,
  normalizeReadingPosition,
} from '../validation'

export const SOURCE_KINDS = ['article', 'markdown', 'writing'] as const

export interface CreateSourceInput {
  id?: Uuid
  title: string
  kind: SourceKind
  text: string
  contentHash?: string
  readingPosition?: (Omit<ReadingPosition, 'updatedAt'> & { updatedAt?: string }) | null
}

export interface UpdateSourceInput {
  title?: string
  kind?: SourceKind
  text?: string
  contentHash?: string
  readingPosition?: (Omit<ReadingPosition, 'updatedAt'> & { updatedAt?: string }) | null
}

export interface UpdateReadingPositionInput {
  blockIndex: number
  charOffset: number
  progress?: number
}

export interface SourcesRepository {
  createSource(input: CreateSourceInput): Promise<SourceRecord>
  getSource(id: Uuid): Promise<SourceRecord | undefined>
  listSources(): Promise<SourceRecord[]>
  updateSource(id: Uuid, patch: UpdateSourceInput): Promise<SourceRecord>
  updateReadingPosition(id: Uuid, position: UpdateReadingPositionInput): Promise<SourceRecord>
  deleteSource(id: Uuid): Promise<void>
}

function validateSourceText(value: unknown): asserts value is string {
  assertString(value, 'text')
  if (value.trim().length === 0) {
    throw new LocalStorageValidationError('Source text is required.')
  }
}

function validateContentHash(value: unknown): asserts value is string {
  assertNonEmptyString(value, 'contentHash')
}

export function createSourcesRepository(ctx: LocalDataContext): SourcesRepository {
  const { db, now, newId } = ctx

  return {
    async createSource(input) {
      const timestamp = now()
      assertNonEmptyString(input.title, 'title')
      assertOneOf(input.kind, SOURCE_KINDS, 'kind')
      validateSourceText(input.text)
      if (input.contentHash !== undefined) {
        validateContentHash(input.contentHash)
      }
      const contentHash = input.contentHash ?? (await sha256Hex(input.text))
      const readingPosition =
        input.readingPosition === undefined
          ? null
          : input.readingPosition === null
            ? null
            : normalizeReadingPosition(input.readingPosition, timestamp)

      const record: SourceRecord = {
        id: input.id ?? newId(),
        title: input.title,
        kind: input.kind,
        text: input.text,
        contentHash,
        readingPosition,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      return runStorageOperation(() =>
        db.transaction('rw', db.sources, async () => {
          await db.sources.add(record)
          return record
        }),
      )
    },

    async getSource(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'source id')
        return db.sources.get(id)
      })
    },

    async listSources() {
      return runStorageOperation(() => db.sources.orderBy('updatedAt').reverse().toArray())
    },

    async updateSource(id, patch) {
      assertNonEmptyString(id, 'source id')
      if (patch.title !== undefined) assertNonEmptyString(patch.title, 'title')
      if (patch.kind !== undefined) assertOneOf(patch.kind, SOURCE_KINDS, 'kind')
      if (patch.text !== undefined) validateSourceText(patch.text)
      if (patch.contentHash !== undefined) validateContentHash(patch.contentHash)

      const textChanged = patch.text !== undefined
      const nextHash =
        patch.contentHash ?? (textChanged ? await sha256Hex(patch.text as string) : undefined)

      return runStorageOperation(() =>
        db.transaction('rw', db.sources, async () => {
          const existing = await db.sources.get(id)
          if (!existing) {
            throw new LocalStorageNotFoundError('Source not found.')
          }

          const timestamp = now()
          const updated: SourceRecord = {
            ...existing,
            title: patch.title ?? existing.title,
            kind: patch.kind ?? existing.kind,
            text: patch.text ?? existing.text,
            contentHash: nextHash ?? existing.contentHash,
            readingPosition:
              patch.readingPosition === undefined
                ? existing.readingPosition
                : patch.readingPosition === null
                  ? null
                  : normalizeReadingPosition(patch.readingPosition, timestamp),
            updatedAt: timestamp,
          }

          await db.sources.put(updated)
          return updated
        }),
      )
    },

    async updateReadingPosition(id, position) {
      assertNonEmptyString(id, 'source id')
      const timestamp = now()
      const normalized = normalizeReadingPosition(position, timestamp)

      return runStorageOperation(() =>
        db.transaction('rw', db.sources, async () => {
          const existing = await db.sources.get(id)
          if (!existing) {
            throw new LocalStorageNotFoundError('Source not found.')
          }
          const updated: SourceRecord = {
            ...existing,
            readingPosition: normalized,
            updatedAt: timestamp,
          }
          await db.sources.put(updated)
          return updated
        }),
      )
    },

    async deleteSource(id) {
      assertNonEmptyString(id, 'source id')
      return runStorageOperation(() =>
        db.transaction('rw', db.sources, async () => {
          await db.sources.delete(id)
        }),
      )
    },
  }
}
