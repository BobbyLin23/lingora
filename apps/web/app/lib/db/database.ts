import Dexie, { type Table, type Transaction } from 'dexie'
import { LocalStorageUnavailableError, runStorageOperation } from './errors'
import type {
  AttemptRecord,
  ConversationRecord,
  DecisionRecord,
  DraftRecord,
  ExpressionRecord,
  JudgmentRecord,
  MessageRecord,
  ReviewItemRecord,
  ScenarioRecord,
  SettingRecord,
  SourceRecord,
  XpEventRecord,
} from './types'

export const LOCAL_DB_NAME = 'lingora-local'

export const LOCAL_APP_VERSION = '0.1.0'

export const LOCAL_SCHEMA_V1 = {
  sources: 'id, updatedAt, createdAt, contentHash',
  expressions: 'id, sourceId, normalized, status, updatedAt, createdAt',
  conversations: 'id, sourceId, expressionId, updatedAt',
  messages: 'id, conversationId, createdAt, [conversationId+createdAt]',
  scenarios: 'id, expressionId, createdAt',
  attempts: 'id, reviewItemId, scenarioId, status, submittedAt, [reviewItemId+submittedAt]',
  judgments: 'id, attemptId, createdAt',
  decisions: 'id, attemptId, createdAt',
  reviewItems: 'id, expressionId, policyVersion, dueAt, state, [state+dueAt]',
  xpEvents: 'id, &attemptId, createdAt',
  settings: 'key, updatedAt',
  drafts: 'id, reviewItemId, scenarioId, updatedAt',
} satisfies Record<string, string>

export const LOCAL_SCHEMA_VERSION = 1

export interface LocalSchemaVersionDefinition {
  version: number
  stores: Record<string, string | null>
  upgrade?: (transaction: Transaction) => Promise<void> | void
}

export const LOCAL_SCHEMA_VERSIONS: readonly LocalSchemaVersionDefinition[] = [
  {
    version: 1,
    stores: LOCAL_SCHEMA_V1,
  },
]

export function registerLocalSchema(
  db: Dexie,
  versions: readonly LocalSchemaVersionDefinition[] = LOCAL_SCHEMA_VERSIONS,
): Dexie {
  for (const schemaVersion of versions) {
    const version = db.version(schemaVersion.version).stores(schemaVersion.stores)
    if (schemaVersion.upgrade) {
      version.upgrade(async (transaction) => {
        await schemaVersion.upgrade?.(transaction)
      })
    }
  }
  return db
}

export class LingoraDatabase extends Dexie {
  declare sources: Table<SourceRecord, string>
  declare expressions: Table<ExpressionRecord, string>
  declare conversations: Table<ConversationRecord, string>
  declare messages: Table<MessageRecord, string>
  declare scenarios: Table<ScenarioRecord, string>
  declare attempts: Table<AttemptRecord, string>
  declare judgments: Table<JudgmentRecord, string>
  declare decisions: Table<DecisionRecord, string>
  declare reviewItems: Table<ReviewItemRecord, string>
  declare xpEvents: Table<XpEventRecord, string>
  declare settings: Table<SettingRecord, string>
  declare drafts: Table<DraftRecord, string>

  constructor(name = LOCAL_DB_NAME) {
    super(name)
    registerLocalSchema(this)
  }
}

let singletonDatabase: LingoraDatabase | undefined

export function isLocalStorageAvailable(): boolean {
  return typeof globalThis.indexedDB !== 'undefined'
}

export function getLocalDatabase(): LingoraDatabase {
  if (!isLocalStorageAvailable()) {
    throw new LocalStorageUnavailableError()
  }
  if (!singletonDatabase) {
    singletonDatabase = new LingoraDatabase()
  }
  return singletonDatabase
}

export async function openLocalDatabase(
  db: LingoraDatabase = getLocalDatabase(),
): Promise<LingoraDatabase> {
  return runStorageOperation(async () => {
    await db.open()
    return db
  })
}

export async function closeLocalDatabase(): Promise<void> {
  if (singletonDatabase?.isOpen()) {
    singletonDatabase.close()
  }
}

export async function deleteLocalDatabase(name = LOCAL_DB_NAME): Promise<void> {
  if (!isLocalStorageAvailable()) {
    throw new LocalStorageUnavailableError()
  }
  await runStorageOperation(async () => {
    await Dexie.delete(name)
  })
}
