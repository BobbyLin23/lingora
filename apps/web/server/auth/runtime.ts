import { createDatabase } from '@lingora/db'
import { createAppAuth, type AppAuth } from './app'
import { createAuthConfig, type AuthConfig } from './config'

export interface AuthRuntime {
  auth: AppAuth
  config: AuthConfig
}

let runtime: AuthRuntime | undefined

export function getRuntimeAuth(): AuthRuntime {
  if (runtime) return runtime

  const config = createAuthConfig(process.env)
  const { db } = createDatabase(config.databaseUrl)
  runtime = createAppAuth({ db, config })
  return runtime
}

export function resetRuntimeAuthForTests(): void {
  runtime = undefined
}
