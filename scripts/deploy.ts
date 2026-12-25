import { appendFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const DEFAULT_API_URL = 'https://backboard.railway.com/graphql/v2'
const ACTIVE_STATUSES = new Set(['INITIALIZING', 'QUEUED', 'WAITING', 'BUILDING', 'DEPLOYING'])

const PROJECT_TOKEN_QUERY = `
  query ProjectToken {
    projectToken {
      projectId
      environmentId
    }
  }
`

const LIST_DEPLOYMENTS_QUERY = `
  query Deployments($input: DeploymentListInput!) {
    deployments(input: $input, first: 30) {
      edges {
        node {
          id
          status
          createdAt
          meta
          canRollback
          serviceId
          environmentId
          url
        }
      }
    }
  }
`

const GET_DEPLOYMENT_QUERY = `
  query Deployment($id: String!) {
    deployment(id: $id) {
      id
      status
      createdAt
      meta
      canRollback
      serviceId
      environmentId
      url
    }
  }
`

const TRIGGER_DEPLOYMENT_MUTATION = `
  mutation Deploy($serviceId: String!, $environmentId: String!, $commitSha: String!) {
    serviceInstanceDeployV2(
      serviceId: $serviceId
      environmentId: $environmentId
      commitSha: $commitSha
    )
  }
`

const ROLLBACK_MUTATION = `
  mutation Rollback($id: String!) {
    deploymentRollback(id: $id)
  }
`

export interface DeploymentMeta {
  commitHash?: string | null
  branch?: string | null
  commitMessage?: string | null
}

export interface RailwayDeployment {
  id: string
  status: string
  createdAt?: string | null
  meta?: DeploymentMeta | null
  canRollback?: boolean | null
  serviceId?: string | null
  environmentId?: string | null
  url?: string | null
}

export interface DeploymentRecord {
  mode: 'deploy' | 'rollback'
  commitSha: string
  deploymentId: string
  status: 'SUCCESS'
  url: string
  deployedAt: string
  alreadyDeployed: boolean
  rolledBack: boolean
}

export interface CommonOptions {
  token: string
  serviceId: string
  url: string
  apiUrl?: string
  fetchImpl?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
  now?: () => number
  log?: (message: string) => void
}

export interface DeployOptions extends CommonOptions {
  commitSha: string
  pollIntervalMs?: number
  timeoutMs?: number
  smokeTimeoutMs?: number
  smokeRetryMs?: number
}

export interface RollbackOptions extends CommonOptions {
  deploymentId: string
  smokeTimeoutMs?: number
  smokeRetryMs?: number
}

interface ProjectContext {
  projectId: string
  environmentId: string
}

interface GraphqlEnvelope {
  data?: unknown
  errors?: unknown
}

function defaultSleep(milliseconds: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds))
}

export function formatError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

function requireNonEmpty(value: string | undefined, name: string): string {
  const trimmed = value?.trim()
  if (!trimmed) throw new Error(`${name} is required`)
  return trimmed
}

function normalizeCommitSha(commitSha: string): string {
  const normalized = requireNonEmpty(commitSha, 'commit SHA').toLowerCase()
  if (!/^[0-9a-f]{40}$/.test(normalized)) {
    throw new Error('Commit SHA must be the full 40-character hexadecimal SHA')
  }
  return normalized
}

export function normalizeBaseUrl(value: string): string {
  const trimmed = requireNonEmpty(value, 'DEPLOY_URL')
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('DEPLOY_URL must be a valid URL')
  }
  const loopback =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '[::1]'
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && loopback)) {
    throw new Error('DEPLOY_URL must use HTTPS except for local loopback testing')
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('DEPLOY_URL must be an origin without a path, query or fragment')
  }
  return parsed.origin
}

function extractErrorMessages(errors: unknown): string[] {
  if (!Array.isArray(errors)) return []
  return errors.flatMap((entry) => {
    if (
      entry &&
      typeof entry === 'object' &&
      'message' in entry &&
      typeof entry.message === 'string'
    ) {
      return [entry.message]
    }
    return []
  })
}

async function railwayGraphql<T>(
  options: CommonOptions,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  const fetchImpl = options.fetchImpl ?? fetch
  const apiUrl = options.apiUrl ?? DEFAULT_API_URL
  const response = await fetchImpl(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'project-access-token': requireNonEmpty(options.token, 'RAILWAY_TOKEN'),
    },
    body: JSON.stringify({ query, variables }),
  })
  const raw = await response.text()
  let payload: GraphqlEnvelope
  try {
    payload = JSON.parse(raw) as GraphqlEnvelope
  } catch {
    throw new Error(`Railway API returned invalid JSON (HTTP ${response.status})`)
  }
  if (!response.ok) {
    throw new Error(`Railway API request failed with HTTP ${response.status}`)
  }
  const messages = extractErrorMessages(payload.errors)
  if (messages.length > 0) {
    throw new Error(`Railway API error: ${messages.join('; ')}`)
  }
  if (!payload.data || typeof payload.data !== 'object') {
    throw new Error('Railway API returned no data')
  }
  return payload.data as T
}

async function getProjectContext(options: CommonOptions): Promise<ProjectContext> {
  const data = await railwayGraphql<{
    projectToken?: { projectId?: unknown; environmentId?: unknown }
  }>(options, PROJECT_TOKEN_QUERY, {})
  const projectId = data.projectToken?.projectId
  const environmentId = data.projectToken?.environmentId
  if (typeof projectId !== 'string' || typeof environmentId !== 'string') {
    throw new Error('Railway project token did not resolve a project and environment')
  }
  return { projectId, environmentId }
}

function parseMeta(value: unknown): DeploymentMeta | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  return {
    commitHash: typeof record.commitHash === 'string' ? record.commitHash : null,
    branch: typeof record.branch === 'string' ? record.branch : null,
    commitMessage: typeof record.commitMessage === 'string' ? record.commitMessage : null,
  }
}

function parseDeployment(value: unknown): RailwayDeployment {
  if (!value || typeof value !== 'object') throw new Error('Railway returned an invalid deployment')
  const record = value as Record<string, unknown>
  if (typeof record.id !== 'string' || typeof record.status !== 'string') {
    throw new Error('Railway deployment is missing an id or status')
  }
  return {
    id: record.id,
    status: record.status,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : null,
    meta: parseMeta(record.meta),
    canRollback: typeof record.canRollback === 'boolean' ? record.canRollback : null,
    serviceId: typeof record.serviceId === 'string' ? record.serviceId : null,
    environmentId: typeof record.environmentId === 'string' ? record.environmentId : null,
    url: typeof record.url === 'string' ? record.url : null,
  }
}

async function listDeployments(
  options: CommonOptions,
  context: ProjectContext,
): Promise<RailwayDeployment[]> {
  const data = await railwayGraphql<{ deployments?: { edges?: unknown } }>(
    options,
    LIST_DEPLOYMENTS_QUERY,
    {
      input: {
        projectId: context.projectId,
        environmentId: context.environmentId,
        serviceId: options.serviceId,
      },
    },
  )
  const edges = data.deployments?.edges
  if (!Array.isArray(edges)) throw new Error('Railway returned an invalid deployment list')
  const deployments = edges.flatMap((edge) => {
    if (!edge || typeof edge !== 'object' || !('node' in edge)) return []
    try {
      return [parseDeployment(edge.node)]
    } catch {
      return []
    }
  })
  return deployments.sort((left, right) =>
    (right.createdAt ?? '').localeCompare(left.createdAt ?? ''),
  )
}

async function getDeployment(
  options: CommonOptions,
  deploymentId: string,
): Promise<RailwayDeployment> {
  const data = await railwayGraphql<{ deployment?: unknown }>(options, GET_DEPLOYMENT_QUERY, {
    id: deploymentId,
  })
  return parseDeployment(data.deployment)
}

async function triggerDeployment(
  options: CommonOptions,
  context: ProjectContext,
  commitSha: string,
): Promise<string> {
  const data = await railwayGraphql<{ serviceInstanceDeployV2?: unknown }>(
    options,
    TRIGGER_DEPLOYMENT_MUTATION,
    {
      serviceId: options.serviceId,
      environmentId: context.environmentId,
      commitSha,
    },
  )
  if (typeof data.serviceInstanceDeployV2 !== 'string' || !data.serviceInstanceDeployV2) {
    throw new Error('Railway did not return a deployment ID')
  }
  return data.serviceInstanceDeployV2
}

async function rollbackDeploymentApi(options: CommonOptions, deploymentId: string): Promise<void> {
  const data = await railwayGraphql<{ deploymentRollback?: unknown }>(options, ROLLBACK_MUTATION, {
    id: deploymentId,
  })
  if (data.deploymentRollback !== true) {
    throw new Error(`Railway refused to roll back deployment ${deploymentId}`)
  }
}

async function waitForDeployment(
  options: CommonOptions,
  deploymentId: string,
  pollIntervalMs: number,
  timeoutMs: number,
): Promise<RailwayDeployment> {
  const now = options.now ?? Date.now
  const sleep = options.sleep ?? defaultSleep
  const log = options.log ?? (() => {})
  const deadline = now() + timeoutMs
  let deployment = await getDeployment(options, deploymentId)
  let lastStatus = ''
  while (ACTIVE_STATUSES.has(deployment.status)) {
    if (deployment.status !== lastStatus) {
      log(`Railway deployment ${deploymentId} is ${deployment.status}`)
      lastStatus = deployment.status
    }
    if (now() >= deadline) {
      throw new Error(
        `Timed out waiting for Railway deployment ${deploymentId} (last status ${deployment.status})`,
      )
    }
    await sleep(pollIntervalMs)
    deployment = await getDeployment(options, deploymentId)
  }
  if (deployment.status !== 'SUCCESS') {
    throw new Error(`Railway deployment ${deploymentId} ended with status ${deployment.status}`)
  }
  log(`Railway deployment ${deploymentId} is SUCCESS`)
  return deployment
}

interface SmokeOptions {
  baseUrl: string
  expectedCommit: string | null
  fetchImpl: typeof fetch
  smokeTimeoutMs: number
  smokeRetryMs: number
  now: () => number
  sleep: (milliseconds: number) => Promise<void>
  log: (message: string) => void
}

async function smokeOnce(
  baseUrl: string,
  expectedCommit: string | null,
  fetchImpl: typeof fetch,
): Promise<void> {
  const healthResponse = await fetchImpl(`${baseUrl}/api/health`, {
    headers: { 'cache-control': 'no-cache' },
  })
  if (!healthResponse.ok) throw new Error(`/api/health returned HTTP ${healthResponse.status}`)
  let health: unknown
  try {
    health = await healthResponse.json()
  } catch {
    throw new Error('/api/health did not return JSON')
  }
  if (
    !health ||
    typeof health !== 'object' ||
    Array.isArray(health) ||
    Object.keys(health).length !== 1 ||
    (health as { status?: unknown }).status !== 'ok'
  ) {
    throw new Error('/api/health did not return {"status":"ok"}')
  }

  if (expectedCommit) {
    const versionResponse = await fetchImpl(`${baseUrl}/api/version`, {
      headers: { 'cache-control': 'no-cache' },
    })
    if (!versionResponse.ok) throw new Error(`/api/version returned HTTP ${versionResponse.status}`)
    let version: unknown
    try {
      version = await versionResponse.json()
    } catch {
      throw new Error('/api/version did not return JSON')
    }
    const commit =
      version &&
      typeof version === 'object' &&
      'commit' in version &&
      typeof version.commit === 'string'
        ? version.commit.toLowerCase()
        : null
    if (!commit) throw new Error('/api/version did not report a commit')
    if (commit !== expectedCommit) {
      throw new Error(`/api/version reported ${commit} instead of ${expectedCommit}`)
    }
  }

  const homeResponse = await fetchImpl(`${baseUrl}/`, { headers: { 'cache-control': 'no-cache' } })
  if (!homeResponse.ok) throw new Error(`/ returned HTTP ${homeResponse.status}`)
  const contentType = homeResponse.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) throw new Error('/ did not return HTML')
  const html = await homeResponse.text()
  if (!html.includes('Lingora')) throw new Error('/ did not return the Lingora app shell')
}

async function verifyStableUrl(options: SmokeOptions): Promise<void> {
  const deadline = options.now() + options.smokeTimeoutMs
  for (;;) {
    try {
      await smokeOnce(options.baseUrl, options.expectedCommit, options.fetchImpl)
      options.log(
        `Stable URL ${options.baseUrl} verified for commit ${options.expectedCommit ?? 'current deployment'}`,
      )
      return
    } catch (error) {
      if (options.now() >= deadline) {
        throw new Error(
          `Stable URL verification failed for ${options.baseUrl}: ${formatError(error)}`,
          { cause: error },
        )
      }
      await options.sleep(options.smokeRetryMs)
    }
  }
}

function makeSmokeOptions(
  options: CommonOptions,
  baseUrl: string,
  expectedCommit: string | null,
  smokeTimeoutMs: number,
  smokeRetryMs: number,
): SmokeOptions {
  return {
    baseUrl,
    expectedCommit,
    fetchImpl: options.fetchImpl ?? fetch,
    smokeTimeoutMs,
    smokeRetryMs,
    now: options.now ?? Date.now,
    sleep: options.sleep ?? defaultSleep,
    log: options.log ?? (() => {}),
  }
}

export async function deployCommit(options: DeployOptions): Promise<DeploymentRecord> {
  requireNonEmpty(options.token, 'RAILWAY_TOKEN')
  const serviceId = requireNonEmpty(options.serviceId, 'RAILWAY_SERVICE_ID')
  const commitSha = normalizeCommitSha(options.commitSha)
  const baseUrl = normalizeBaseUrl(options.url)
  const log = options.log ?? (() => {})
  const now = options.now ?? Date.now
  const pollIntervalMs = options.pollIntervalMs ?? 10_000
  const timeoutMs = options.timeoutMs ?? 15 * 60_000
  const smokeTimeoutMs = options.smokeTimeoutMs ?? 90_000
  const smokeRetryMs = options.smokeRetryMs ?? 5_000
  const effectiveOptions: CommonOptions = { ...options, serviceId }

  const context = await getProjectContext(effectiveOptions)
  const deployments = await listDeployments(effectiveOptions, context)
  const sameCommit = deployments.find(
    (deployment) => deployment.meta?.commitHash?.toLowerCase() === commitSha,
  )
  const previousGood = deployments.find(
    (deployment) => deployment.status === 'SUCCESS' && deployment.id !== sameCommit?.id,
  )

  let deployment: RailwayDeployment
  let alreadyDeployed = false
  if (sameCommit && (sameCommit.status === 'SUCCESS' || ACTIVE_STATUSES.has(sameCommit.status))) {
    deployment = sameCommit
    alreadyDeployed = sameCommit.status === 'SUCCESS'
    log(
      alreadyDeployed
        ? `Commit ${commitSha} is already deployed as ${sameCommit.id}; verifying the stable URL`
        : `Railway deployment ${sameCommit.id} for commit ${commitSha} is ${sameCommit.status}; waiting for it`,
    )
  } else {
    const deploymentId = await triggerDeployment(effectiveOptions, context, commitSha)
    log(`Triggered Railway deployment ${deploymentId} for commit ${commitSha}`)
    deployment = { id: deploymentId, status: 'QUEUED' }
  }

  if (deployment.status !== 'SUCCESS') {
    deployment = await waitForDeployment(effectiveOptions, deployment.id, pollIntervalMs, timeoutMs)
  }

  const smoke = makeSmokeOptions(effectiveOptions, baseUrl, commitSha, smokeTimeoutMs, smokeRetryMs)
  try {
    await verifyStableUrl(smoke)
  } catch (error) {
    let rollbackNote = ''
    if (previousGood) {
      log(
        `Verification failed; rolling back to deployment ${previousGood.id} (${previousGood.meta?.commitHash ?? 'unknown commit'})`,
      )
      try {
        await rollbackDeploymentApi(effectiveOptions, previousGood.id)
        const previousSha = previousGood.meta?.commitHash?.toLowerCase() ?? null
        await verifyStableUrl(
          makeSmokeOptions(effectiveOptions, baseUrl, previousSha, smokeTimeoutMs, smokeRetryMs),
        )
        rollbackNote = `; rolled back to ${previousGood.id}`
      } catch (rollbackError) {
        throw new Error(
          `${formatError(error)}; rollback to ${previousGood.id} failed: ${formatError(rollbackError)}`,
          { cause: rollbackError },
        )
      }
    }
    throw new Error(`${formatError(error)}${rollbackNote}`, { cause: error })
  }

  return {
    mode: 'deploy',
    commitSha,
    deploymentId: deployment.id,
    status: 'SUCCESS',
    url: baseUrl,
    deployedAt: deployment.createdAt ?? new Date(now()).toISOString(),
    alreadyDeployed,
    rolledBack: false,
  }
}

export async function rollbackToDeployment(options: RollbackOptions): Promise<DeploymentRecord> {
  requireNonEmpty(options.token, 'RAILWAY_TOKEN')
  const serviceId = requireNonEmpty(options.serviceId, 'RAILWAY_SERVICE_ID')
  const deploymentId = requireNonEmpty(options.deploymentId, 'deployment ID')
  const baseUrl = normalizeBaseUrl(options.url)
  const log = options.log ?? (() => {})
  const now = options.now ?? Date.now
  const effectiveOptions: CommonOptions = { ...options, serviceId }

  const context = await getProjectContext(effectiveOptions)
  const deployment = await getDeployment(effectiveOptions, deploymentId)
  if (deployment.serviceId && deployment.serviceId !== serviceId) {
    throw new Error(`Deployment ${deploymentId} belongs to a different Railway service`)
  }
  if (deployment.environmentId && deployment.environmentId !== context.environmentId) {
    throw new Error(`Deployment ${deploymentId} belongs to a different Railway environment`)
  }
  if (deployment.canRollback === false) {
    throw new Error(`Railway deployment ${deploymentId} cannot be rolled back`)
  }

  log(`Rolling back to Railway deployment ${deploymentId}`)
  await rollbackDeploymentApi(effectiveOptions, deploymentId)
  const commitSha = deployment.meta?.commitHash?.toLowerCase() ?? null
  await verifyStableUrl(
    makeSmokeOptions(
      effectiveOptions,
      baseUrl,
      commitSha,
      options.smokeTimeoutMs ?? 90_000,
      options.smokeRetryMs ?? 5_000,
    ),
  )

  return {
    mode: 'rollback',
    commitSha: commitSha ?? 'unknown',
    deploymentId,
    status: 'SUCCESS',
    url: baseUrl,
    deployedAt: new Date(now()).toISOString(),
    alreadyDeployed: false,
    rolledBack: true,
  }
}

function parseIntegerEnv(name: string, fallback: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${name} must be a positive integer`)
  return parsed
}

function commonCliOptions(): CommonOptions {
  return {
    token: process.env.RAILWAY_TOKEN ?? '',
    serviceId: process.env.RAILWAY_SERVICE_ID ?? '',
    url: process.env.DEPLOY_URL ?? '',
    apiUrl: process.env.RAILWAY_API_URL || DEFAULT_API_URL,
    log: (message) => console.log(message),
  }
}

async function appendGithubOutput(lines: string[]): Promise<void> {
  const outputPath = process.env.GITHUB_OUTPUT
  if (!outputPath) return
  await appendFile(outputPath, `${lines.join('\n')}\n`)
}

async function appendStepSummary(markdown: string): Promise<void> {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY
  if (!summaryPath) return
  await appendFile(summaryPath, `${markdown}\n`)
}

function recordSummary(record: DeploymentRecord): string {
  const result = record.rolledBack
    ? 'rolled back'
    : record.alreadyDeployed
      ? 'already deployed; re-verified'
      : 'deployed and verified'
  return [
    '## Production deployment',
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Commit | \`${record.commitSha}\` |`,
    `| Railway deployment | \`${record.deploymentId}\` |`,
    `| Stable URL | ${record.url} |`,
    `| Result | ${result} |`,
    `| Recorded at | ${record.deployedAt} |`,
  ].join('\n')
}

async function writeRecord(record: DeploymentRecord): Promise<void> {
  const recordPath = process.env.DEPLOY_RECORD_PATH || 'deployment-record.json'
  await writeFile(resolve(process.cwd(), recordPath), `${JSON.stringify(record, null, 2)}\n`)
}

async function runCli(args: string[]): Promise<void> {
  const mode = args[0] === 'rollback' ? 'rollback' : 'deploy'
  const common = commonCliOptions()
  let record: DeploymentRecord

  if (mode === 'rollback') {
    const deploymentId = args[1] ?? process.env.ROLLBACK_DEPLOYMENT_ID ?? ''
    if (!deploymentId)
      throw new Error('Usage: node scripts/deploy.ts rollback <railway-deployment-id>')
    record = await rollbackToDeployment({
      token: common.token,
      serviceId: common.serviceId,
      url: common.url,
      apiUrl: common.apiUrl,
      deploymentId,
      smokeTimeoutMs: parseIntegerEnv('DEPLOY_SMOKE_TIMEOUT_MS', 90_000),
      smokeRetryMs: parseIntegerEnv('DEPLOY_SMOKE_RETRY_MS', 5_000),
      log: common.log,
    })
  } else {
    record = await deployCommit({
      token: common.token,
      serviceId: common.serviceId,
      url: common.url,
      apiUrl: common.apiUrl,
      commitSha: process.env.DEPLOY_COMMIT_SHA ?? '',
      pollIntervalMs: parseIntegerEnv('DEPLOY_POLL_INTERVAL_MS', 10_000),
      timeoutMs: parseIntegerEnv('DEPLOY_TIMEOUT_MS', 15 * 60_000),
      smokeTimeoutMs: parseIntegerEnv('DEPLOY_SMOKE_TIMEOUT_MS', 90_000),
      smokeRetryMs: parseIntegerEnv('DEPLOY_SMOKE_RETRY_MS', 5_000),
      log: common.log,
    })
  }

  await writeRecord(record)
  await appendGithubOutput([
    `commit_sha=${record.commitSha}`,
    `deployment_id=${record.deploymentId}`,
    `url=${record.url}`,
    `already_deployed=${record.alreadyDeployed}`,
    `rolled_back=${record.rolledBack}`,
  ])
  await appendStepSummary(recordSummary(record))
  console.log(JSON.stringify(record))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2)).catch(async (error: unknown) => {
    const message = formatError(error)
    console.error(`Deployment failed: ${message}`)
    await appendStepSummary(`## Production deployment failed\n\n\`${message}\`\n`)
    process.exitCode = 1
  })
}
