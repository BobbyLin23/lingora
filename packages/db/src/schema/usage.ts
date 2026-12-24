import { sql } from 'drizzle-orm'
import { bigint, check, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { user } from './auth.js'

// AI usage metadata only: token counts, cost estimate, and routing identifiers.
// Prompts, responses, drafts, and source text must never be stored here.
export const usageEvents = pgTable(
  'usage_events',
  {
    id: uuid('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    requestId: uuid('request_id').notNull().unique(),
    task: text('task').notNull(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    costMicros: bigint('cost_micros', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    index('usage_events_user_id_created_at_idx').on(table.userId, table.createdAt),
    check('usage_events_task_check', sql`length(${table.task}) > 0`),
    check('usage_events_provider_check', sql`length(${table.provider}) > 0`),
    check('usage_events_model_check', sql`length(${table.model}) > 0`),
    check('usage_events_input_tokens_check', sql`${table.inputTokens} >= 0`),
    check('usage_events_output_tokens_check', sql`${table.outputTokens} >= 0`),
    check('usage_events_cost_micros_check', sql`${table.costMicros} >= 0`),
  ],
)
