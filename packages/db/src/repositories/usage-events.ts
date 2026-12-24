import { and, desc, eq } from 'drizzle-orm'
import type { QueryableDatabase } from '../client.js'
import { usageEvents } from '../schema/index.js'

export type UsageEvent = typeof usageEvents.$inferSelect
export type NewUsageEvent = Omit<typeof usageEvents.$inferInsert, 'userId' | 'createdAt'>

export interface RecordUsageEventResult {
  event: UsageEvent
  created: boolean
}

export interface ListUsageEventsOptions {
  limit?: number
}

export class UsageOwnershipError extends Error {
  constructor(message = 'Usage request ID belongs to another user') {
    super(message)
    this.name = 'UsageOwnershipError'
  }
}

export function createUsageEventRepository(db: QueryableDatabase) {
  return {
    /**
     * Record one usage event idempotently by `request_id`. A retry from the
     * same user returns the original row; reusing a request ID across users is
     * rejected instead of leaking the other user's row.
     */
    async record(userId: string, input: NewUsageEvent): Promise<RecordUsageEventResult> {
      const [inserted] = await db
        .insert(usageEvents)
        .values({ ...input, userId })
        .onConflictDoNothing({ target: usageEvents.requestId })
        .returning()
      if (inserted) return { event: inserted, created: true }

      const [existing] = await db
        .select()
        .from(usageEvents)
        .where(eq(usageEvents.requestId, input.requestId))
        .limit(1)
      if (!existing) throw new Error('Failed to record usage event')
      if (existing.userId !== userId) throw new UsageOwnershipError()
      return { event: existing, created: false }
    },

    async listByUser(userId: string, options: ListUsageEventsOptions = {}): Promise<UsageEvent[]> {
      const limit = Math.min(Math.max(options.limit ?? 50, 1), 200)
      return db
        .select()
        .from(usageEvents)
        .where(eq(usageEvents.userId, userId))
        .orderBy(desc(usageEvents.createdAt), desc(usageEvents.id))
        .limit(limit)
    },

    async findByRequestIdForUser(
      userId: string,
      requestId: string,
    ): Promise<UsageEvent | undefined> {
      const [row] = await db
        .select()
        .from(usageEvents)
        .where(and(eq(usageEvents.requestId, requestId), eq(usageEvents.userId, userId)))
        .limit(1)
      return row
    },
  }
}
