import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import ts from 'typescript'
import type Dexie from 'dexie'
import type * as Lingora from '../../app/lib/db/index'

const HARNESS_PATH = '/__lingora_local_storage_test__'
const HARNESS_URL = `http://127.0.0.1:3000${HARNESS_PATH}/`
const WEB_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const DB_SOURCE_ROOT = path.join(WEB_ROOT, 'app', 'lib', 'db')
const require = createRequire(import.meta.url)
const DEXIE_MODULE_PATH = path.join(
  path.dirname(require.resolve('dexie/package.json')),
  'dist',
  'dexie.mjs',
)

type HarnessWindow = Window & {
  __Dexie: typeof Dexie
  __lingora: typeof Lingora
  __lingoraReady?: boolean
  __lingoraError?: string
}

function rewriteSpecifiers(source: string): string {
  const rewrite = (specifier: string): string => {
    if (specifier === 'dexie') return `${HARNESS_PATH}/vendor/dexie.mjs`
    if (specifier.startsWith('.')) {
      if (specifier.endsWith('.js') || specifier.endsWith('.mjs')) return specifier
      return `${specifier}.js`
    }
    return specifier
  }

  return source
    .replace(
      /(\bfrom\s*)(['"])([^'"]+)\2/g,
      (_match, prefix: string, quote: string, specifier: string) => {
        return `${prefix}${quote}${rewrite(specifier)}${quote}`
      },
    )
    .replace(
      /(\bimport\s*)(['"])([^'"]+)\2/g,
      (_match, prefix: string, quote: string, specifier: string) => {
        return `${prefix}${quote}${rewrite(specifier)}${quote}`
      },
    )
}

function transpileModule(source: string, filename: string): string {
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      isolatedModules: true,
      verbatimModuleSyntax: false,
      useDefineForClassFields: true,
    },
  })
  return rewriteSpecifiers(output.outputText)
}

async function openHarness(page: Page): Promise<void> {
  const dexieSource = await readFile(DEXIE_MODULE_PATH, 'utf8')
  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Lingora local storage harness</title></head>
<body>
<script type="module">
import Dexie from '${HARNESS_PATH}/vendor/dexie.mjs'
import * as lingora from '${HARNESS_PATH}/src/lib/db/index.js'
window.__Dexie = Dexie
window.__lingora = lingora
window.__lingoraReady = true
</script>
</body>
</html>`

  await page.route(new RegExp(HARNESS_PATH), async (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname === `${HARNESS_PATH}/`) {
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
      return
    }
    if (pathname === `${HARNESS_PATH}/vendor/dexie.mjs`) {
      await route.fulfill({
        status: 200,
        contentType: 'text/javascript; charset=utf-8',
        body: dexieSource,
      })
      return
    }
    if (pathname.startsWith(`${HARNESS_PATH}/src/`)) {
      const relativePath = decodeURIComponent(
        pathname.slice(`${HARNESS_PATH}/src/`.length),
      ).replace(/\.js$/, '.ts')
      const filePath = path.join(WEB_ROOT, 'app', relativePath)
      const normalizedRoot = `${DB_SOURCE_ROOT}${path.sep}`
      if (!filePath.startsWith(normalizedRoot)) {
        await route.fulfill({ status: 404, body: 'Not found' })
        return
      }
      try {
        const source = await readFile(filePath, 'utf8')
        const script = transpileModule(source, filePath)
        await route.fulfill({
          status: 200,
          contentType: 'text/javascript; charset=utf-8',
          body: script,
        })
      } catch {
        await route.fulfill({ status: 404, body: 'Not found' })
      }
      return
    }
    await route.fulfill({ status: 404, body: 'Not found' })
  })

  await page.goto(HARNESS_URL)
  await waitForHarness(page)
}

async function waitForHarness(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const harness = window as unknown as HarnessWindow
    return harness.__lingoraReady === true || typeof harness.__lingoraError === 'string'
  })
  const error = await page.evaluate(() => {
    const harness = window as unknown as HarnessWindow
    return harness.__lingoraError ?? null
  })
  if (error) throw new Error(error)
}

test('persists sources, positions, expressions, attempts, drafts, and settings across reload', async ({
  page,
}) => {
  await openHarness(page)

  const created = await page.evaluate(async () => {
    const { LingoraDatabase, createLocalData } = (window as unknown as HarnessWindow).__lingora
    const db = new LingoraDatabase('lingora-test-persistence')
    const data = createLocalData({ db })

    const source = await data.sources.createSource({
      title: 'At scale',
      kind: 'article',
      text: 'Hello world',
    })
    const positioned = await data.sources.updateReadingPosition(source.id, {
      blockIndex: 2,
      charOffset: 5,
      progress: 0.25,
    })
    const expression = await data.expressions.createExpression({
      surface: '  At   Scale ',
      sense: 'when something has to work for many people',
      plainMeaning: 'for large volume',
      examples: ['Grow at scale.'],
      sourceId: source.id,
      sourceSentence: 'Hello world',
      anchor: { blockIndex: 2, charOffset: 0, length: 5, quote: 'Hello' },
    })
    const conversation = await data.tutor.createConversation({
      sourceId: source.id,
      expressionId: expression.id,
    })
    const message = await data.tutor.createMessage({
      conversationId: conversation.id,
      role: 'tutor',
      content: 'Nice phrase to keep.',
    })
    const scenario = await data.review.createScenario({
      expressionId: expression.id,
      situation: 'A small bakery takes on many more customers.',
      question: 'What becomes hard to do?',
      sampleAnswer: 'Handwritten notes will not work at scale.',
      suggestedLength: 30,
      promptVersion: 'scenario.v1',
    })
    const reviewItem = await data.review.createReviewItem({
      expressionId: expression.id,
      policyVersion: 'policy.v1',
      gapIndex: 0,
      dueAt: '2026-12-25T00:00:00.000Z',
      state: 'due',
    })
    const draft = await data.review.saveDraft({
      reviewItemId: reviewItem.id,
      scenarioId: scenario.id,
      text: 'Handwritten notes will not work at scale.',
      hintSequence: [
        {
          id: '01900000-0000-7000-8000-000000000201',
          level: 1,
          requestedAt: '2026-12-24T10:00:00.000Z',
          text: 'Think about volume.',
        },
      ],
    })
    const attempt = await data.review.submitAttempt(draft.id)
    const judged = await data.review.updateAttemptStatus(attempt.id, 'judged')
    const judgment = await data.review.addJudgment({
      attemptId: attempt.id,
      rawOutcome: 'appropriate_target',
      quotedSpan: 'at scale',
      reason: 'Uses the intended sense.',
      confidence: 0.92,
      provider: 'test-provider',
      model: 'test-model',
      promptVersion: 'judge.v1',
    })
    const decision = await data.review.addDecision({
      attemptId: attempt.id,
      policyVersion: 'policy.v1',
      previousGapIndex: 0,
      nextGapIndex: 1,
      nextDueAt: '2026-12-28T00:00:00.000Z',
      reasonCode: 'independent_use',
      reasonText: 'Used the expression independently.',
      outcome: 'independent',
    })
    const xpOne = await data.review.awardXp({
      attemptId: attempt.id,
      amount: 10,
      reason: 'completion',
    })
    const xpTwo = await data.review.awardXp({
      attemptId: attempt.id,
      amount: 10,
      reason: 'completion',
    })
    const xpEvents = await data.review.listXpEvents()
    await data.settings.setSetting('theme', 'dark')
    const deviceId = await data.settings.getDeviceId()
    const snapshot = await data.snapshot.exportSnapshot()

    return {
      sourceId: source.id,
      contentHash: source.contentHash,
      readingPosition: positioned.readingPosition,
      expression,
      messageId: message.id,
      draftId: draft.id,
      draftHintId: draft.hintSequence[0]?.id,
      attemptHintId: attempt.hintSequence[0]?.id,
      snapshotDraftHintId: snapshot.data.drafts[0]?.hintSequence[0]?.id,
      snapshotAttemptHintId: snapshot.data.attempts[0]?.hintSequence[0]?.id,
      attemptId: attempt.id,
      attemptStatus: judged.status,
      judgmentId: judgment.id,
      decisionId: decision.id,
      xpSame: xpOne.id === xpTwo.id,
      xpCount: xpEvents.length,
      deviceId,
      snapshot,
    }
  })

  expect(created.contentHash).toBe(createHash('sha256').update('Hello world').digest('hex'))
  expect(created.readingPosition).toMatchObject({
    blockIndex: 2,
    charOffset: 5,
    progress: 0.25,
  })
  expect(created.expression.normalized).toBe('at scale')
  expect(created.attemptStatus).toBe('judged')
  expect(created.draftHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(created.attemptHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(created.snapshotDraftHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(created.snapshotAttemptHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(created.xpSame).toBe(true)
  expect(created.xpCount).toBe(1)
  expect(created.snapshot).toMatchObject({
    format: 'lingora-local-export',
    snapshotVersion: 1,
    schemaVersion: 1,
    appVersion: '0.1.0',
    deviceId: created.deviceId,
  })
  expect(created.snapshot.data.sources).toHaveLength(1)
  expect(created.snapshot.data.expressions).toHaveLength(1)
  expect(created.snapshot.data.conversations).toHaveLength(1)
  expect(created.snapshot.data.messages).toHaveLength(1)
  expect(created.snapshot.data.scenarios).toHaveLength(1)
  expect(created.snapshot.data.attempts).toHaveLength(1)
  expect(created.snapshot.data.judgments).toHaveLength(1)
  expect(created.snapshot.data.decisions).toHaveLength(1)
  expect(created.snapshot.data.reviewItems).toHaveLength(1)
  expect(created.snapshot.data.xpEvents).toHaveLength(1)
  expect(created.snapshot.data.drafts).toHaveLength(1)
  expect(created.snapshot.data.settings).toHaveLength(2)

  await page.reload()
  await waitForHarness(page)

  const reloaded = await page.evaluate(async () => {
    const { LingoraDatabase, createLocalData } = (window as unknown as HarnessWindow).__lingora
    const db = new LingoraDatabase('lingora-test-persistence')
    const data = createLocalData({ db })

    const sources = await data.sources.listSources()
    const source = await data.sources.getSource(sources[0]!.id)
    const expressions = await data.expressions.listExpressions()
    const drafts = await data.review.listDrafts()
    const attempts = await data.review.listAttempts()
    const settings = await data.settings.listSettings()
    const snapshot = await data.snapshot.exportSnapshot()

    let emptyDraftError: { name?: string; code?: string } | null = null
    try {
      const draft = await data.review.saveDraft({
        reviewItemId: drafts[0]!.reviewItemId,
        scenarioId: drafts[0]!.scenarioId,
        text: '   ',
      })
      await data.review.submitAttempt(draft.id)
    } catch (error) {
      const caught = error as { name?: string; code?: string }
      emptyDraftError = { name: caught.name, code: caught.code }
    }

    let missingScenarioError: { name?: string; code?: string } | null = null
    try {
      const draft = await data.review.saveDraft({
        reviewItemId: drafts[0]!.reviewItemId,
        scenarioId: '01900000-0000-7000-8000-000000000000',
        text: 'A valid draft with no scenario.',
      })
      await data.review.submitAttempt(draft.id)
    } catch (error) {
      const caught = error as { name?: string; code?: string }
      missingScenarioError = { name: caught.name, code: caught.code }
    }

    let invalidPositionError: { name?: string; code?: string } | null = null
    try {
      await data.sources.updateReadingPosition(source!.id, {
        blockIndex: 0,
        charOffset: 0,
        progress: 2,
      })
    } catch (error) {
      const caught = error as { name?: string; code?: string }
      invalidPositionError = { name: caught.name, code: caught.code }
    }

    const sourceAfterInvalid = await data.sources.getSource(source!.id)
    return {
      source,
      expression: expressions[0],
      draftCount: drafts.length,
      draftHintId: drafts[0]?.hintSequence[0]?.id,
      attemptHintId: attempts[0]?.hintSequence[0]?.id,
      snapshotDraftHintId: snapshot.data.drafts[0]?.hintSequence[0]?.id,
      snapshotAttemptHintId: snapshot.data.attempts[0]?.hintSequence[0]?.id,
      attemptCount: attempts.length,
      settingKeys: settings.map((setting) => setting.key),
      snapshot,
      emptyDraftError,
      missingScenarioError,
      invalidPositionError,
      readingPositionAfterInvalid: sourceAfterInvalid?.readingPosition,
    }
  })

  expect(reloaded.source).toMatchObject({
    title: 'At scale',
    kind: 'article',
    text: 'Hello world',
    contentHash: created.contentHash,
    readingPosition: created.readingPosition,
  })
  expect(reloaded.expression).toMatchObject({
    id: created.expression.id,
    normalized: 'at scale',
    sourceSentence: 'Hello world',
  })
  expect(reloaded.draftCount).toBe(1)
  expect(reloaded.draftHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(reloaded.attemptHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(reloaded.snapshotDraftHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(reloaded.snapshotAttemptHintId).toBe('01900000-0000-7000-8000-000000000201')
  expect(reloaded.attemptCount).toBe(1)
  expect(reloaded.settingKeys).toEqual(['device.id', 'theme'])
  expect(reloaded.snapshot.data.sources[0]?.id).toBe(created.sourceId)
  expect(reloaded.snapshot.deviceId).toBe(created.deviceId)
  expect(reloaded.emptyDraftError).toEqual({
    name: 'LocalStorageValidationError',
    code: 'validation',
  })
  expect(reloaded.missingScenarioError).toEqual({
    name: 'LocalStorageValidationError',
    code: 'validation',
  })
  expect(reloaded.invalidPositionError).toEqual({
    name: 'LocalStorageValidationError',
    code: 'validation',
  })
  expect(reloaded.readingPositionAfterInvalid).toMatchObject({
    blockIndex: 2,
    charOffset: 5,
    progress: 0.25,
  })
})

test('migrates an older versioned Dexie schema into the current store definitions', async ({
  page,
}) => {
  await openHarness(page)

  const result = await page.evaluate(async () => {
    const harness = window as unknown as HarnessWindow
    const DexieCtor = harness.__Dexie
    const lingora = harness.__lingora
    const dbName = 'lingora-test-migration'
    const now = '2026-12-24T08:00:00.000Z'
    const sourceId = '01900000-0000-7000-8000-000000000101'
    const expressionId = '01900000-0000-7000-8000-000000000102'

    const legacyV1Schema = {
      sources: 'id, updatedAt, createdAt',
      expressions: 'id, sourceId, updatedAt',
      conversations: 'id, sourceId, updatedAt',
      messages: 'id, conversationId, createdAt',
      scenarios: 'id, expressionId, createdAt',
      attempts: 'id, reviewItemId, scenarioId, submittedAt',
      judgments: 'id, attemptId, createdAt',
      decisions: 'id, attemptId, createdAt',
      reviewItems: 'id, expressionId, dueAt, state',
      xpEvents: 'id, &attemptId, createdAt',
      settings: 'key, updatedAt',
    }

    const legacy = new DexieCtor(dbName)
    legacy.version(1).stores(legacyV1Schema)
    await legacy.open()
    await legacy.table('sources').put({
      id: sourceId,
      title: 'Legacy article',
      text: 'Legacy article text.',
      createdAt: now,
      updatedAt: now,
      readingPosition: { paragraph: 2, offset: 7 },
    })
    await legacy.table('expressions').put({
      id: expressionId,
      sourceId,
      surface: 'at scale',
      sense: 'large volume',
      createdAt: now,
      updatedAt: now,
    })
    await legacy.table('settings').put({ key: 'theme', value: 'light', updatedAt: now })
    legacy.close()

    const upgraded = new DexieCtor(dbName)
    lingora.registerLocalSchema(upgraded, [
      { version: 1, stores: legacyV1Schema },
      {
        version: 2,
        stores: lingora.LOCAL_SCHEMA_V1,
        upgrade: async (transaction) => {
          await transaction
            .table('sources')
            .toCollection()
            .modify((source: Record<string, unknown>) => {
              source.kind = source.kind ?? 'article'
              source.contentHash = source.contentHash ?? 'legacy-hash'
              const legacyPosition = source.readingPosition as
                | { paragraph?: number; offset?: number }
                | null
                | undefined
              if (legacyPosition && typeof legacyPosition.paragraph === 'number') {
                source.readingPosition = {
                  blockIndex: legacyPosition.paragraph,
                  charOffset: legacyPosition.offset ?? 0,
                  updatedAt: source.updatedAt,
                }
              }
            })
          await transaction
            .table('expressions')
            .toCollection()
            .modify((expression: Record<string, unknown>) => {
              expression.normalized = expression.normalized ?? 'at scale'
              expression.plainMeaning = expression.plainMeaning ?? 'large volume'
              expression.examples = expression.examples ?? []
              expression.zhHelp = expression.zhHelp ?? null
              expression.sourceSentence = expression.sourceSentence ?? 'Legacy article text.'
              expression.anchor = expression.anchor ?? {
                blockIndex: 0,
                charOffset: 0,
                length: 0,
                quote: '',
              }
              expression.origin = expression.origin ?? 'manual'
              expression.status = expression.status ?? 'active'
            })
        },
      },
    ])
    await upgraded.open()

    const tables = upgraded.tables.map((table) => table.name).sort()
    const migratedSource = await upgraded.table('sources').get(sourceId)
    const migratedExpression = await upgraded.table('expressions').get(expressionId)
    const migratedSetting = await upgraded.table('settings').get('theme')
    const drafts = await upgraded.table('drafts').toArray()
    const version = upgraded.verno
    upgraded.close()

    return {
      version,
      tables,
      migratedSource,
      migratedExpression,
      migratedSetting,
      drafts,
    }
  })

  expect(result.version).toBe(2)
  expect(result.tables).toEqual([
    'attempts',
    'conversations',
    'decisions',
    'drafts',
    'expressions',
    'judgments',
    'messages',
    'reviewItems',
    'scenarios',
    'settings',
    'sources',
    'xpEvents',
  ])
  expect(result.migratedSource).toMatchObject({
    id: '01900000-0000-7000-8000-000000000101',
    title: 'Legacy article',
    text: 'Legacy article text.',
    kind: 'article',
    contentHash: 'legacy-hash',
    readingPosition: {
      blockIndex: 2,
      charOffset: 7,
      updatedAt: '2026-12-24T08:00:00.000Z',
    },
  })
  expect(result.migratedExpression).toMatchObject({
    id: '01900000-0000-7000-8000-000000000102',
    normalized: 'at scale',
    plainMeaning: 'large volume',
    examples: [],
    zhHelp: null,
    anchor: { blockIndex: 0, charOffset: 0, length: 0, quote: '' },
    origin: 'manual',
    status: 'active',
  })
  expect(result.migratedSetting).toEqual({
    key: 'theme',
    value: 'light',
    updatedAt: '2026-12-24T08:00:00.000Z',
  })
  expect(result.drafts).toEqual([])
})

test('maps quota failures and rolls back a multi-store transaction', async ({ page }) => {
  await openHarness(page)

  const result = await page.evaluate(async () => {
    const { LingoraDatabase, createLocalData } = (window as unknown as HarnessWindow).__lingora
    const db = new LingoraDatabase('lingora-test-quota')
    const data = createLocalData({ db })
    const source = await data.sources.createSource({
      title: 'Quota article',
      kind: 'article',
      text: 'Some article text.',
    })
    const conversation = await data.tutor.createConversation({ sourceId: source.id })
    const conversationBefore = await data.tutor.getConversation(conversation.id)

    const originalPut = IDBObjectStore.prototype.put
    let patchRestored = false
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (this.name === 'conversations') {
        IDBObjectStore.prototype.put = originalPut
        patchRestored = true
        throw new DOMException('Quota exceeded for test', 'QuotaExceededError')
      }
      return key === undefined ? originalPut.call(this, value) : originalPut.call(this, value, key)
    }

    let quotaError: { name?: string; code?: string; message?: string } | null = null
    try {
      await data.tutor.createMessage({
        conversationId: conversation.id,
        role: 'tutor',
        content: 'This message should be rolled back.',
      })
    } catch (error) {
      const caught = error as { name?: string; code?: string; message?: string }
      quotaError = { name: caught.name, code: caught.code, message: caught.message }
    } finally {
      IDBObjectStore.prototype.put = originalPut
    }

    const messagesAfterFailure = await data.tutor.listMessages(conversation.id)
    const conversationAfterFailure = await data.tutor.getConversation(conversation.id)
    const successMessage = await data.tutor.createMessage({
      conversationId: conversation.id,
      role: 'tutor',
      content: 'This message should persist.',
    })
    const messagesAfterSuccess = await data.tutor.listMessages(conversation.id)

    return {
      quotaError,
      patchRestored,
      messagesAfterFailure,
      conversationBefore,
      conversationAfterFailure,
      successMessage,
      messagesAfterSuccess,
    }
  })

  expect(result.quotaError).toMatchObject({
    name: 'LocalStorageQuotaError',
    code: 'quota_exceeded',
  })
  expect(result.quotaError?.message).toContain('Local storage is full')
  expect(result.patchRestored).toBe(true)
  expect(result.messagesAfterFailure).toEqual([])
  expect(result.conversationAfterFailure).toEqual(result.conversationBefore)
  expect(result.messagesAfterSuccess).toHaveLength(1)
  expect(result.messagesAfterSuccess[0]?.id).toBe(result.successMessage.id)
})

test('restores snapshots atomically and rolls back failed restores', async ({ page }) => {
  await openHarness(page)

  const result = await page.evaluate(async () => {
    const { LingoraDatabase, createLocalData, newUuidV7 } = (window as unknown as HarnessWindow)
      .__lingora
    const db = new LingoraDatabase('lingora-test-restore')
    const data = createLocalData({ db })
    const source = await data.sources.createSource({
      title: 'Original title',
      kind: 'article',
      text: 'Original text.',
    })
    const expression = await data.expressions.createExpression({
      surface: 'at scale',
      sense: 'large volume',
      plainMeaning: 'for large volume',
      sourceId: source.id,
      sourceSentence: 'Original text.',
      anchor: { blockIndex: 0, charOffset: 0, length: 4, quote: 'Orig' },
    })
    const scenario = await data.review.createScenario({
      expressionId: expression.id,
      situation: 'A bakery grows.',
      question: 'What gets harder?',
      sampleAnswer: 'Hands will not scale.',
      suggestedLength: 20,
      promptVersion: 'scenario.v1',
    })
    const reviewItem = await data.review.createReviewItem({
      expressionId: expression.id,
      policyVersion: 'policy.v1',
      gapIndex: 0,
      dueAt: '2026-12-25T00:00:00.000Z',
      state: 'due',
    })
    const draft = await data.review.saveDraft({
      reviewItemId: reviewItem.id,
      scenarioId: scenario.id,
      text: 'Original draft.',
      hintSequence: [
        {
          id: '01900000-0000-7000-8000-000000000202',
          level: 2,
          requestedAt: '2026-12-24T11:00:00.000Z',
          text: 'A second-level hint.',
        },
      ],
    })
    const attempt = await data.review.submitAttempt(draft.id)
    await data.review.awardXp({ attemptId: attempt.id, amount: 10, reason: 'completion' })
    const originalSnapshot = await data.snapshot.exportSnapshot()

    const badSnapshot = JSON.parse(JSON.stringify(originalSnapshot)) as typeof originalSnapshot
    badSnapshot.data.sources[0]!.title = 'Should not survive'
    badSnapshot.data.xpEvents.push({
      ...badSnapshot.data.xpEvents[0]!,
      id: newUuidV7(),
    })

    let rollbackError: { name?: string; code?: string } | null = null
    try {
      await data.snapshot.restoreSnapshot(badSnapshot)
    } catch (error) {
      const caught = error as { name?: string; code?: string }
      rollbackError = { name: caught.name, code: caught.code }
    }

    const afterRollback = await data.snapshot.exportSnapshot()

    const restoredSnapshot = JSON.parse(JSON.stringify(originalSnapshot)) as typeof originalSnapshot
    restoredSnapshot.data.sources[0]!.title = 'Restored title'
    await data.snapshot.restoreSnapshot(restoredSnapshot)
    const afterRestore = await data.snapshot.exportSnapshot()

    let versionError: { name?: string; code?: string } | null = null
    try {
      await data.snapshot.restoreSnapshot({
        ...restoredSnapshot,
        schemaVersion: 99,
      })
    } catch (error) {
      const caught = error as { name?: string; code?: string }
      versionError = { name: caught.name, code: caught.code }
    }
    const afterVersionFailure = await data.snapshot.exportSnapshot()

    return {
      rollbackError,
      afterRollbackTitle: afterRollback.data.sources[0]?.title,
      afterRollbackXpCount: afterRollback.data.xpEvents.length,
      afterRollbackDraftHintId: afterRollback.data.drafts[0]?.hintSequence[0]?.id,
      afterRestoreTitle: afterRestore.data.sources[0]?.title,
      afterRestoreXpCount: afterRestore.data.xpEvents.length,
      afterRestoreDraftHintId: afterRestore.data.drafts[0]?.hintSequence[0]?.id,
      afterRestoreAttemptHintId: afterRestore.data.attempts[0]?.hintSequence[0]?.id,
      versionError,
      afterVersionFailureTitle: afterVersionFailure.data.sources[0]?.title,
    }
  })

  expect(result.rollbackError).toEqual({
    name: 'LocalStorageConflictError',
    code: 'conflict',
  })
  expect(result.afterRollbackTitle).toBe('Original title')
  expect(result.afterRollbackXpCount).toBe(1)
  expect(result.afterRollbackDraftHintId).toBe('01900000-0000-7000-8000-000000000202')
  expect(result.afterRestoreTitle).toBe('Restored title')
  expect(result.afterRestoreXpCount).toBe(1)
  expect(result.afterRestoreDraftHintId).toBe('01900000-0000-7000-8000-000000000202')
  expect(result.afterRestoreAttemptHintId).toBe('01900000-0000-7000-8000-000000000202')
  expect(result.versionError).toEqual({
    name: 'LocalStorageVersionError',
    code: 'version_mismatch',
  })
  expect(result.afterVersionFailureTitle).toBe('Restored title')
})
