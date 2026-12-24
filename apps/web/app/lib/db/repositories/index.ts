import { resolveLocalDataContext, type LocalDataOptions } from '../context'
import { getLocalDatabase, type LingoraDatabase } from '../database'
import { createExpressionsRepository, type ExpressionsRepository } from './expressions'
import { createReviewRepository, type ReviewRepository } from './review'
import { createSettingsRepository, type SettingsRepository } from './settings'
import { createSnapshotRepository, type SnapshotRepository } from './snapshot'
import { createSourcesRepository, type SourcesRepository } from './sources'
import { createTutorRepository, type TutorRepository } from './tutor'

export interface LocalDataService {
  db: LingoraDatabase
  sources: SourcesRepository
  expressions: ExpressionsRepository
  tutor: TutorRepository
  review: ReviewRepository
  settings: SettingsRepository
  snapshot: SnapshotRepository
}

export function createLocalData(options: LocalDataOptions = {}): LocalDataService {
  const context = resolveLocalDataContext(options)
  const settings = createSettingsRepository(context)
  return {
    db: context.db,
    sources: createSourcesRepository(context),
    expressions: createExpressionsRepository(context),
    tutor: createTutorRepository(context),
    review: createReviewRepository(context),
    settings,
    snapshot: createSnapshotRepository(context, settings),
  }
}

let defaultService: LocalDataService | undefined

export function getLocalData(): LocalDataService {
  if (!defaultService) {
    defaultService = createLocalData({ db: getLocalDatabase() })
  }
  return defaultService
}
