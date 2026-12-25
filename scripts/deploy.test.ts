import { describe, expect, it } from 'vitest'
import {
  deployCommit,
  normalizeBaseUrl,
  rollbackToDeployment,
  type DeploymentMeta,
  type RailwayDeployment,
} from './deploy'

const NEW_SHA = '1111111111111111111111111111111111111111'
const OLD_SHA = '2222222222222222222222222222222222222222'
const BASE_URL = 'https://lingora.example.test'

interface GraphqlCall {
  query: string
  variables: Record<string, unknown>
  token: string | null
}

interface MockState {
  deployments: RailwayDeployment[]
  deploymentDetails: Record<string, RailwayDeployment>
  detailStatusSequence?: string[]
  triggerId: string
  rollbackResult: boolean
  appState: {
    commit: string | null
    healthStatus?: number
    versionStatus?: number
    homeStatus?: number
  }
  calls: GraphqlCall[]
  appRequests: string[]
}

function createState(overrides: Partial<MockState> = {}): MockState {
  return {
    deployments: [],
    deploymentDetails: {},
    triggerId: 'dep-new',
    rollbackResult: true,
    appState: { commit: NEW_SHA },
    calls: [],
    appRequests: [],
    ...overrides,
  }
}

function createFetch(state: MockState): typeof fetch {
  return async (input, init) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.startsWith(BASE_URL)) {
      state.appRequests.push(new URL(url).pathname)
      if (url === `${BASE_URL}/api/health`) {
        return new Response(JSON.stringify({ status: 'ok' }), {
          status: state.appState.healthStatus ?? 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url === `${BASE_URL}/api/version`) {
        return new Response(JSON.stringify({ commit: state.appState.commit }), {
          status: state.appState.versionStatus ?? 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url === `${BASE_URL}/`) {
        return new Response(
          '<!doctype html><html lang="en"><head><title>Lingora</title></head><body></body></html>',
          {
            status: state.appState.homeStatus ?? 200,
            headers: { 'content-type': 'text/html; charset=utf-8' },
          },
        )
      }
      return new Response('not found', { status: 404 })
    }

    const body = JSON.parse(String(init?.body ?? '{}')) as {
      query?: string
      variables?: Record<string, unknown>
    }
    const query = body.query ?? ''
    const variables = body.variables ?? {}
    const headers = new Headers(init?.headers)
    state.calls.push({ query, variables, token: headers.get('project-access-token') })

    const respond = (data: unknown) =>
      new Response(JSON.stringify({ data }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })

    if (query.includes('projectToken')) {
      return respond({ projectToken: { projectId: 'project-1', environmentId: 'env-1' } })
    }
    if (query.includes('serviceInstanceDeployV2')) {
      const commitSha = String(variables.commitSha)
      state.deploymentDetails[state.triggerId] = {
        id: state.triggerId,
        status: 'QUEUED',
        createdAt: '2026-12-24T00:00:00.000Z',
        meta: { commitHash: commitSha },
        canRollback: true,
        serviceId: 'svc-1',
        environmentId: 'env-1',
      }
      return respond({ serviceInstanceDeployV2: state.triggerId })
    }
    if (query.includes('deploymentRollback')) {
      if (state.rollbackResult && state.appState.commit !== OLD_SHA) {
        state.appState.commit = OLD_SHA
      }
      return respond({ deploymentRollback: state.rollbackResult })
    }
    if (query.includes('deployments(')) {
      return respond({
        deployments: {
          edges: state.deployments.map((node) => ({ node })),
        },
      })
    }
    if (query.includes('deployment(')) {
      const id = String(variables.id)
      const existing = state.deploymentDetails[id]
      if (!existing) return respond({ deployment: null })
      const status = state.detailStatusSequence?.shift()
      const next = status ? { ...existing, status } : existing
      state.deploymentDetails[id] = next
      return respond({ deployment: next })
    }
    return new Response(JSON.stringify({ errors: [{ message: `Unexpected query: ${query}` }] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
}

function createClock() {
  let current = Date.parse('2026-12-24T00:00:00.000Z')
  return {
    now: () => current,
    sleep: async (milliseconds: number) => {
      current += milliseconds
    },
  }
}

function makeDeployment(
  id: string,
  status: string,
  commitHash: string,
  createdAt = '2026-12-23T00:00:00.000Z',
): RailwayDeployment {
  const meta: DeploymentMeta = { commitHash }
  return {
    id,
    status,
    createdAt,
    meta,
    canRollback: status === 'SUCCESS',
    serviceId: 'svc-1',
    environmentId: 'env-1',
  }
}

describe('deployCommit', () => {
  it('triggers one deployment for the exact commit, verifies the URL, and records metadata', async () => {
    const state = createState({
      deployments: [makeDeployment('dep-previous', 'SUCCESS', OLD_SHA)],
      detailStatusSequence: ['BUILDING', 'DEPLOYING', 'SUCCESS'],
    })
    const clock = createClock()
    const logs: string[] = []

    const record = await deployCommit({
      token: 'test-token',
      serviceId: 'svc-1',
      url: `${BASE_URL}/`,
      commitSha: NEW_SHA,
      fetchImpl: createFetch(state),
      now: clock.now,
      sleep: clock.sleep,
      log: (message) => logs.push(message),
      pollIntervalMs: 10,
      timeoutMs: 1000,
      smokeTimeoutMs: 100,
      smokeRetryMs: 5,
    })

    expect(record).toMatchObject({
      mode: 'deploy',
      commitSha: NEW_SHA,
      deploymentId: 'dep-new',
      status: 'SUCCESS',
      url: BASE_URL,
      alreadyDeployed: false,
      rolledBack: false,
    })
    const triggers = state.calls.filter((call) => call.query.includes('serviceInstanceDeployV2'))
    expect(triggers).toHaveLength(1)
    expect(triggers[0]).toMatchObject({
      token: 'test-token',
      variables: { serviceId: 'svc-1', environmentId: 'env-1', commitSha: NEW_SHA },
    })
    expect(state.appRequests).toEqual(expect.arrayContaining(['/api/health', '/api/version', '/']))
    expect(logs.some((line) => line.includes('SUCCESS'))).toBe(true)
  })

  it('reuses an existing successful deployment for the same commit', async () => {
    const state = createState({
      deployments: [makeDeployment('dep-existing', 'SUCCESS', NEW_SHA)],
      deploymentDetails: {
        'dep-existing': makeDeployment('dep-existing', 'SUCCESS', NEW_SHA),
      },
    })
    const clock = createClock()

    const record = await deployCommit({
      token: 'test-token',
      serviceId: 'svc-1',
      url: BASE_URL,
      commitSha: NEW_SHA,
      fetchImpl: createFetch(state),
      now: clock.now,
      sleep: clock.sleep,
      pollIntervalMs: 10,
      timeoutMs: 1000,
      smokeTimeoutMs: 100,
      smokeRetryMs: 5,
    })

    expect(record).toMatchObject({
      deploymentId: 'dep-existing',
      alreadyDeployed: true,
      rolledBack: false,
    })
    expect(state.calls.some((call) => call.query.includes('serviceInstanceDeployV2'))).toBe(false)
  })

  it('fails when the Railway deployment ends unsuccessfully and does not redeploy or roll back', async () => {
    const state = createState({
      deployments: [makeDeployment('dep-previous', 'SUCCESS', OLD_SHA)],
      detailStatusSequence: ['BUILDING', 'FAILED'],
    })
    const clock = createClock()

    await expect(
      deployCommit({
        token: 'test-token',
        serviceId: 'svc-1',
        url: BASE_URL,
        commitSha: NEW_SHA,
        fetchImpl: createFetch(state),
        now: clock.now,
        sleep: clock.sleep,
        pollIntervalMs: 10,
        timeoutMs: 1000,
        smokeTimeoutMs: 100,
        smokeRetryMs: 5,
      }),
    ).rejects.toThrow('ended with status FAILED')
    expect(state.calls.some((call) => call.query.includes('deploymentRollback'))).toBe(false)
    expect(state.appRequests).toEqual([])
  })

  it('rolls back to the previous successful deployment when verification fails', async () => {
    const state = createState({
      deployments: [makeDeployment('dep-previous', 'SUCCESS', OLD_SHA)],
      detailStatusSequence: ['BUILDING', 'SUCCESS'],
      appState: { commit: OLD_SHA },
    })
    const clock = createClock()
    const logs: string[] = []

    await expect(
      deployCommit({
        token: 'test-token',
        serviceId: 'svc-1',
        url: BASE_URL,
        commitSha: NEW_SHA,
        fetchImpl: createFetch(state),
        now: clock.now,
        sleep: clock.sleep,
        log: (message) => logs.push(message),
        pollIntervalMs: 10,
        timeoutMs: 1000,
        smokeTimeoutMs: 20,
        smokeRetryMs: 5,
      }),
    ).rejects.toThrow(`rolled back to dep-previous`)

    const rollbacks = state.calls.filter((call) => call.query.includes('deploymentRollback'))
    expect(rollbacks).toHaveLength(1)
    expect(rollbacks[0]?.variables).toEqual({ id: 'dep-previous' })
    expect(logs.some((line) => line.includes('rolling back'))).toBe(true)
  })

  it('rejects non-HTTPS production origins', async () => {
    await expect(
      deployCommit({
        token: 'test-token',
        serviceId: 'svc-1',
        url: 'http://lingora.example.test',
        commitSha: NEW_SHA,
        fetchImpl: createFetch(createState()),
      }),
    ).rejects.toThrow('DEPLOY_URL must use HTTPS')
  })
})

describe('rollbackToDeployment', () => {
  it('rolls back to a previous deployment and verifies its commit', async () => {
    const state = createState({
      deploymentDetails: {
        'dep-old': makeDeployment('dep-old', 'SUCCESS', OLD_SHA),
      },
      appState: { commit: OLD_SHA },
    })
    const clock = createClock()

    const record = await rollbackToDeployment({
      token: 'test-token',
      serviceId: 'svc-1',
      url: BASE_URL,
      deploymentId: 'dep-old',
      fetchImpl: createFetch(state),
      now: clock.now,
      sleep: clock.sleep,
      smokeTimeoutMs: 100,
      smokeRetryMs: 5,
    })

    expect(record).toMatchObject({
      mode: 'rollback',
      commitSha: OLD_SHA,
      deploymentId: 'dep-old',
      rolledBack: true,
    })
    expect(state.calls.filter((call) => call.query.includes('deploymentRollback'))).toHaveLength(1)
    expect(state.appRequests).toEqual(expect.arrayContaining(['/api/health', '/api/version', '/']))
  })
})

describe('normalizeBaseUrl', () => {
  it('allows local HTTP loopback for testing', () => {
    expect(normalizeBaseUrl('http://127.0.0.1:3000/')).toBe('http://127.0.0.1:3000')
  })

  it('rejects paths', () => {
    expect(() => normalizeBaseUrl('https://lingora.example.test/app')).toThrow('origin')
  })
})
