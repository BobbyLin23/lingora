import type { LocalDataContext } from '../context'
import {
  LocalStorageConflictError,
  LocalStorageNotFoundError,
  LocalStorageValidationError,
  runStorageOperation,
} from '../errors'
import type {
  ConversationRecord,
  MessageCorrection,
  MessageRecord,
  MessageRole,
  MessageStatus,
  Uuid,
} from '../types'
import {
  assertNonEmptyString,
  assertOneOf,
  assertOptionalStringOrNull,
  assertString,
} from '../validation'

export const MESSAGE_ROLES = ['tutor', 'tutee'] as const
export const MESSAGE_STATUSES = ['streaming', 'complete', 'failed'] as const

export interface CreateConversationInput {
  id?: Uuid
  sourceId: Uuid
  expressionId?: Uuid | null
}

export interface CreateMessageInput {
  id?: Uuid
  conversationId: Uuid
  role: MessageRole
  content: string
  correction?: MessageCorrection | null
  status?: MessageStatus
  provider?: string | null
  model?: string | null
  requestId?: string | null
}

export interface UpdateMessageInput {
  content?: string
  correction?: MessageCorrection | null
  status?: MessageStatus
  provider?: string | null
  model?: string | null
  requestId?: string | null
}

export interface TutorRepository {
  createConversation(input: CreateConversationInput): Promise<ConversationRecord>
  getConversation(id: Uuid): Promise<ConversationRecord | undefined>
  listConversations(sourceId?: Uuid): Promise<ConversationRecord[]>
  updateConversation(id: Uuid, patch: { expressionId?: Uuid | null }): Promise<ConversationRecord>
  deleteConversation(id: Uuid): Promise<void>
  createMessage(input: CreateMessageInput): Promise<MessageRecord>
  updateMessage(id: Uuid, patch: UpdateMessageInput): Promise<MessageRecord>
  getMessage(id: Uuid): Promise<MessageRecord | undefined>
  listMessages(conversationId: Uuid): Promise<MessageRecord[]>
}

function normalizeCorrection(value: unknown): MessageCorrection | null {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object') {
    throw new LocalStorageValidationError('correction must contain original, suggestion, and why.')
  }
  const correction = value as Partial<MessageCorrection>
  assertString(correction.original, 'correction.original')
  assertString(correction.suggestion, 'correction.suggestion')
  assertString(correction.why, 'correction.why')
  return {
    original: correction.original,
    suggestion: correction.suggestion,
    why: correction.why,
  }
}

export function createTutorRepository(ctx: LocalDataContext): TutorRepository {
  const { db, now, newId } = ctx

  return {
    async createConversation(input) {
      const timestamp = now()
      assertNonEmptyString(input.sourceId, 'sourceId')
      assertOptionalStringOrNull(input.expressionId, 'expressionId')
      const record: ConversationRecord = {
        id: input.id ?? newId(),
        sourceId: input.sourceId,
        expressionId: input.expressionId ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.sources, db.expressions, db.conversations], async () => {
          const source = await db.sources.get(record.sourceId)
          if (!source) throw new LocalStorageNotFoundError('Source not found.')
          if (record.expressionId !== null) {
            const expression = await db.expressions.get(record.expressionId)
            if (!expression) {
              throw new LocalStorageNotFoundError('Expression not found.')
            }
          }
          await db.conversations.add(record)
          return record
        }),
      )
    },

    async getConversation(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'conversation id')
        return db.conversations.get(id)
      })
    },

    async listConversations(sourceId) {
      return runStorageOperation(async () => {
        if (sourceId !== undefined) assertNonEmptyString(sourceId, 'sourceId')
        const records =
          sourceId === undefined
            ? await db.conversations.toArray()
            : await db.conversations.where('sourceId').equals(sourceId).toArray()
        return records.sort(
          (left, right) =>
            right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
        )
      })
    },

    async updateConversation(id, patch) {
      assertNonEmptyString(id, 'conversation id')
      if (patch.expressionId !== undefined) {
        assertOptionalStringOrNull(patch.expressionId, 'expressionId')
      }
      return runStorageOperation(() =>
        db.transaction('rw', [db.expressions, db.conversations], async () => {
          const existing = await db.conversations.get(id)
          if (!existing) throw new LocalStorageNotFoundError('Conversation not found.')
          if (patch.expressionId !== undefined && patch.expressionId !== null) {
            const expression = await db.expressions.get(patch.expressionId)
            if (!expression) {
              throw new LocalStorageNotFoundError('Expression not found.')
            }
          }
          const updated: ConversationRecord = {
            ...existing,
            expressionId:
              patch.expressionId === undefined ? existing.expressionId : patch.expressionId,
            updatedAt: now(),
          }
          await db.conversations.put(updated)
          return updated
        }),
      )
    },

    async deleteConversation(id) {
      assertNonEmptyString(id, 'conversation id')
      return runStorageOperation(() =>
        db.transaction('rw', [db.conversations, db.messages], async () => {
          await db.messages.where('conversationId').equals(id).delete()
          await db.conversations.delete(id)
        }),
      )
    },

    async createMessage(input) {
      const timestamp = now()
      assertNonEmptyString(input.conversationId, 'conversationId')
      assertOneOf(input.role, MESSAGE_ROLES, 'role')
      assertString(input.content, 'content')
      const correction = normalizeCorrection(input.correction)
      const status = input.status ?? 'complete'
      assertOneOf(status, MESSAGE_STATUSES, 'status')
      assertOptionalStringOrNull(input.provider, 'provider')
      assertOptionalStringOrNull(input.model, 'model')
      assertOptionalStringOrNull(input.requestId, 'requestId')

      const record: MessageRecord = {
        id: input.id ?? newId(),
        conversationId: input.conversationId,
        role: input.role,
        content: input.content,
        correction,
        status,
        provider: input.provider ?? null,
        model: input.model ?? null,
        requestId: input.requestId ?? null,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      return runStorageOperation(() =>
        db.transaction('rw', [db.conversations, db.messages], async () => {
          const conversation = await db.conversations.get(record.conversationId)
          if (!conversation) {
            throw new LocalStorageNotFoundError('Conversation not found.')
          }
          await db.messages.add(record)
          await db.conversations.put({ ...conversation, updatedAt: timestamp })
          return record
        }),
      )
    },

    async updateMessage(id, patch) {
      assertNonEmptyString(id, 'message id')
      if (patch.content !== undefined) assertString(patch.content, 'content')
      if (patch.correction !== undefined) normalizeCorrection(patch.correction)
      if (patch.status !== undefined) assertOneOf(patch.status, MESSAGE_STATUSES, 'status')
      assertOptionalStringOrNull(patch.provider, 'provider')
      assertOptionalStringOrNull(patch.model, 'model')
      assertOptionalStringOrNull(patch.requestId, 'requestId')

      return runStorageOperation(() =>
        db.transaction('rw', db.messages, async () => {
          const existing = await db.messages.get(id)
          if (!existing) throw new LocalStorageNotFoundError('Message not found.')
          if (existing.status === 'complete') {
            throw new LocalStorageConflictError(
              'Completed messages are append-only and cannot be changed.',
            )
          }
          const updated: MessageRecord = {
            ...existing,
            content: patch.content ?? existing.content,
            correction:
              patch.correction === undefined
                ? existing.correction
                : normalizeCorrection(patch.correction),
            status: patch.status ?? existing.status,
            provider: patch.provider === undefined ? existing.provider : patch.provider,
            model: patch.model === undefined ? existing.model : patch.model,
            requestId: patch.requestId === undefined ? existing.requestId : patch.requestId,
            updatedAt: now(),
          }
          await db.messages.put(updated)
          return updated
        }),
      )
    },

    async getMessage(id) {
      return runStorageOperation(() => {
        assertNonEmptyString(id, 'message id')
        return db.messages.get(id)
      })
    },

    async listMessages(conversationId) {
      assertNonEmptyString(conversationId, 'conversationId')
      return runStorageOperation(async () => {
        const records = await db.messages.where('conversationId').equals(conversationId).toArray()
        return records.sort(
          (left, right) =>
            left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id),
        )
      })
    },
  }
}
