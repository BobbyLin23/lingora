export type IsoTimestamp = string
export type Uuid = string

export type SourceKind = 'article' | 'markdown' | 'writing'

export interface ReadingPosition {
  blockIndex: number
  charOffset: number
  progress?: number
  updatedAt: IsoTimestamp
}

export interface SourceRecord {
  id: Uuid
  title: string
  kind: SourceKind
  text: string
  contentHash: string
  readingPosition: ReadingPosition | null
  createdAt: IsoTimestamp
  updatedAt: IsoTimestamp
}

export interface SourceAnchor {
  blockIndex: number
  charOffset: number
  length: number
  quote: string
}

export type ExpressionOrigin = 'manual' | 'ai_suggestion'

export type ExpressionStatus = 'active' | 'paused' | 'archived' | 'prompt_quality_review'

export interface ExpressionRecord {
  id: Uuid
  surface: string
  normalized: string
  sense: string
  plainMeaning: string
  examples: string[]
  zhHelp: string | null
  sourceId: Uuid
  sourceSentence: string
  anchor: SourceAnchor
  origin: ExpressionOrigin
  status: ExpressionStatus
  createdAt: IsoTimestamp
  updatedAt: IsoTimestamp
}

export interface ConversationRecord {
  id: Uuid
  sourceId: Uuid
  expressionId: Uuid | null
  createdAt: IsoTimestamp
  updatedAt: IsoTimestamp
}

export type MessageRole = 'tutor' | 'tutee'

export type MessageStatus = 'streaming' | 'complete' | 'failed'

export interface MessageCorrection {
  original: string
  suggestion: string
  why: string
}

export interface MessageRecord {
  id: Uuid
  conversationId: Uuid
  role: MessageRole
  content: string
  correction: MessageCorrection | null
  status: MessageStatus
  provider: string | null
  model: string | null
  requestId: string | null
  createdAt: IsoTimestamp
  updatedAt: IsoTimestamp
}

export type ReviewItemState =
  | 'scheduled'
  | 'due'
  | 'drafting'
  | 'evaluating'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'invalidated'
  | 'paused'
  | 'archived'

export interface ReviewItemRecord {
  id: Uuid
  expressionId: Uuid
  policyVersion: string
  gapIndex: number
  dueAt: IsoTimestamp
  state: ReviewItemState
  lastDecisionId: Uuid | null
  createdAt: IsoTimestamp
}

export interface ScenarioLeakCheck {
  status: 'accepted' | 'rejected'
  reasons: string[]
  checkedAt: IsoTimestamp
  fingerprint: string | null
}

export interface ScenarioRecord {
  id: Uuid
  expressionId: Uuid
  situation: string
  question: string
  sampleAnswer: string
  suggestedLength: number
  promptVersion: string
  leakCheck: ScenarioLeakCheck
  createdAt: IsoTimestamp
}

export type HintLevel = 1 | 2 | 3

export interface HintEvent {
  id: Uuid
  level: HintLevel
  requestedAt: IsoTimestamp
  text: string
}

export interface DraftRecord {
  id: Uuid
  reviewItemId: Uuid
  scenarioId: Uuid
  text: string
  hintSequence: HintEvent[]
  sourceOpened: boolean
  createdAt: IsoTimestamp
  updatedAt: IsoTimestamp
}

export type AttemptStatus = 'judging' | 'judged' | 'failed' | 'invalid'

export interface AttemptRecord {
  id: Uuid
  reviewItemId: Uuid
  scenarioId: Uuid
  draft: string
  hintSequence: HintEvent[]
  sourceOpened: boolean
  submittedAt: IsoTimestamp
  status: AttemptStatus
}

export type JudgmentRawOutcome =
  | 'appropriate_target'
  | 'inappropriate_target'
  | 'valid_alternative'
  | 'unclear'
  | 'no_recall'

export type RecallOutcome =
  | 'independent'
  | 'assisted'
  | 'clear_miss'
  | 'valid_alternative'
  | 'inconclusive'

export interface JudgmentRecord {
  id: Uuid
  attemptId: Uuid
  rawOutcome: JudgmentRawOutcome
  outcome: JudgmentRawOutcome
  quotedSpan: string
  reason: string
  confidence: number
  provider: string
  model: string
  promptVersion: string
  createdAt: IsoTimestamp
}

export interface DecisionRecord {
  id: Uuid
  attemptId: Uuid
  policyVersion: string
  previousGapIndex: number
  nextGapIndex: number
  nextDueAt: IsoTimestamp
  reasonCode: string
  reasonText: string
  outcome?: RecallOutcome
  createdAt: IsoTimestamp
}

export interface XpEventRecord {
  id: Uuid
  attemptId: Uuid
  amount: number
  reason: string
  createdAt: IsoTimestamp
}

export interface SettingRecord {
  key: string
  value: unknown
  updatedAt: IsoTimestamp
}

export interface LocalDataTables {
  sources: SourceRecord[]
  expressions: ExpressionRecord[]
  conversations: ConversationRecord[]
  messages: MessageRecord[]
  scenarios: ScenarioRecord[]
  attempts: AttemptRecord[]
  judgments: JudgmentRecord[]
  decisions: DecisionRecord[]
  reviewItems: ReviewItemRecord[]
  xpEvents: XpEventRecord[]
  settings: SettingRecord[]
  drafts: DraftRecord[]
}

export type LocalStoreName = keyof LocalDataTables

export const LOCAL_EXPORT_FORMAT = 'lingora-local-export' as const

export const LOCAL_EXPORT_VERSION = 1

export interface LocalDataExport {
  format: typeof LOCAL_EXPORT_FORMAT
  snapshotVersion: number
  schemaVersion: number
  appVersion: string
  exportedAt: IsoTimestamp
  deviceId: Uuid
  data: LocalDataTables
}
