# Deployment runbook

**Status:** Deployment pipeline implemented for CNS-1159, provisioned on 25 December 2026 after Bobby confirmed the ADR-0012 baseline, and active from `main`. Railway hosts the `web` service, Neon runs the `lingora` project with the Drizzle schema applied, and Cloudflare DNS serves `https://lingora.bobbylin.top`. The gated Deploy workflow has deployed a verified `main` commit, confirmed `https://lingora.bobbylin.top/api/version` matches the deployed SHA, and kept the stable URL healthy. Remaining operational item: apply the Railway workspace usage limit ($5 soft / $10 hard) and turn off the native autodeploy toggle (the watch pattern currently causes native deploys to be skipped).

**Source:** Repository deployment runbook created 24 December 2026 for [CNS-1159](https://linear.app/bobbylin/issue/CNS-1159/deploy-the-app-to-a-stable-url-after-checks-pass-on-main), updated after baseline approval on 25 December 2026.

**Related:** [Architecture](ARCHITECTURE.md) · [ADR-0012 Railway deployment](../adr/0012-railway-deployment.md) · [ADR-0007 Better Auth](../adr/0007-better-auth-and-oauth.md) · [ADR-0008 Neon and Drizzle](../adr/0008-neon-and-drizzle.md)

## Approved hosting boundary

Accepted architecture and ADR-0012 decide that Railway hosts the Nuxt/Nitro `web` service, Cloudflare DNS manages DNS, and the service deploys from GitHub `main` with one production environment. Neon PostgreSQL and Cloudflare R2 are external managed services; Railway PostgreSQL, Railway Buckets, Redis, a Go service, and a worker are not part of Milestone 1.

Bobby confirmed these ADR-0012 baseline choices on 25 December 2026:

| Choice | Confirmed value | Notes |
| --- | --- | --- |
| Railway plan | Existing Hobby workspace | One small always-on service; no plan change. |
| Region | Singapore `asia-southeast1-eqsg3a` | Matches existing `www.bobbylin.top` service and the existing Neon organisation region. |
| Stable origin | `https://lingora.bobbylin.top` | Existing active Cloudflare zone `bobbylin.top` on the Free plan; new subdomain keeps other records untouched. |
| Cloudflare proxy mode | DNS-only initially | CNAME `lingora` → `irionv5y.up.railway.app`; TXT `_railway-verify.lingora` proves ownership. Test proxied mode with SSE before enabling tutor streaming. |
| Spend limit | $10/month Railway hard limit with $5 early alert | Apply in the Railway dashboard or with `railway usage limit set --target workspace --soft 5 --hard 10`; the connected automation cannot change billing settings. |
| Neon project | Project `lingora` (`wispy-scene-89723971`) in `aws-ap-southeast-1`, PostgreSQL 18, Free plan | Separate from `kira` and `chestnut-chat`. Confirm backup retention before relying on it. |

### Provisioned resources

- **Railway:** project `lingora`, production environment, single `web` service. Source is `BobbyLin23/lingora` branch `main`; native autodeploy is guarded by watch pattern `railway-autodeploy-disabled/**` so main pushes cannot deploy before CI, and the dashboard autodeploy toggle should be turned off as well.
- **Railway service settings:** root directory `/`, build command `pnpm build`, start command `node apps/web/.output/server/index.mjs`, health check `/api/health` (120-second timeout), pre-deploy `node apps/web/.output/server/migrate-cli.mjs packages/db/drizzle` (300-second timeout), region `asia-southeast1-eqsg3a`, one replica, always on, no volumes.
- **Railway variables:** `DATABASE_URL` (Neon connection string, values not committed), `BETTER_AUTH_URL=https://lingora.bobbylin.top`, and `NODE_ENV=production`. Add the remaining server-side variables as features arrive using placeholders/sealed values as appropriate.
- **Neon:** project `lingora` with its default branch and `neondb` database. Drizzle migrations run from the bundled single-runner pre-deploy command; the schema is applied on the first pipeline deploy.
- **Cloudflare:** CNAME `lingora.bobbylin.top` → `irionv5y.up.railway.app` (DNS-only) and TXT `_railway-verify.lingora.bobbylin.top` → `railway-verify=<ownership-token>` (DNS-only). Railway reports the domain verified and the certificate valid.
- **Current live deployment:** the gated Deploy workflow deploys successful `main` commits to `https://lingora.bobbylin.top` and verifies `/`, `/api/health`, and `/api/version`. The first workflow deployment ran the pre-deploy migration (all seven Drizzle tables are present in Neon), returned `{"status":"ok"}` from `/api/health`, and matched the running commit from `/api/version`.

## Deployment pipeline

The deployment pipeline has two workflows:

1. [CI](../../.github/workflows/ci.yml) runs format, lint, typecheck, Vitest unit tests, build, a client-bundle secret scan, and Playwright smoke tests on every pull request and push to `main`, without deploy secrets.
2. [Deploy](../../.github/workflows/deploy.yml) listens for the completion of the `CI` workflow on `main`. Its preflight job runs only when CI concluded `success` for a `push` to `main` in this repository and `vars.RAILWAY_DEPLOY_ENABLED` is not `false`.

The preflight job checks out the exact `workflow_run.head_sha` and confirms `main` still points to that commit. The deploy job then checks out the same commit and runs `node scripts/deploy.ts deploy`. The script:

- authenticates with a Railway project token and resolves the project and environment from `projectToken`;
- checks whether that exact commit already has a successful or active Railway deployment and reuses it instead of deploying twice;
- otherwise calls Railway `serviceInstanceDeployV2` with `commitSha` so the deployment is pinned to the verified commit, then polls until `SUCCESS` or a failure status;
- verifies the stable origin's `/`, `/api/health` (`{"status":"ok"}`), and `/api/version` (the deployed commit matches the verified commit);
- records `commitSha`, `deploymentId`, URL, and timestamp in the GitHub Actions job summary, writes `deployment-record.json` as a workflow artifact, and uses the GitHub `production` environment deployment history.

A failing, cancelled, or skipped CI run produces a conclusion other than `success`, so the deploy job does not run. Railway's native GitHub autodeploy must stay **disabled** on the `web` service; if it were enabled, a push could deploy before CI passes. The watch pattern is a guard, not a substitute for turning the toggle off.

If another commit becomes `main` before an older verified commit starts deploying, the older workflow run skips with a step-summary note; the newer commit deploys when its own CI run passes. This keeps the stable URL on the newest successful `main` commit rather than allowing an out-of-order deploy to overwrite it.

### Required GitHub configuration

The repository secret is configured:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `RAILWAY_TOKEN` | Railway project token scoped to the production environment (least privilege; not an account or workspace token). |

Optional repository variables override workflow defaults: `RAILWAY_SERVICE_ID` (defaults to the provisioned `web` service ID in the workflow), `DEPLOY_URL` (defaults to `https://lingora.bobbylin.top`), and `RAILWAY_DEPLOY_ENABLED=false` to pause automatic deploys and rollback during an incident.

### Railway service settings

- Source: GitHub repository `BobbyLin23/lingora`, branch `main`, with native automatic deployments turned off in service settings (currently also guarded by watch pattern `railway-autodeploy-disabled/**`).
- Root directory: repository root `/` (pnpm workspace and shared packages are at the root).
- Build command: `pnpm build`; Railpack installs the pnpm workspace from the lockfile and reads Node `26.15.1` from `.nvmrc`.
- Start command: `node apps/web/.output/server/index.mjs` (listens on Railway's `$PORT`).
- Health check path: `/api/health`, timeout 120 seconds.
- Pre-deploy command: `node apps/web/.output/server/migrate-cli.mjs packages/db/drizzle` with a 300-second pre-deploy timeout. The command runs `runMigrations` once per deployment in a separate single-runner container; Drizzle's migration journal makes it idempotent and a non-zero exit blocks the release. The migration runner is bundled into the Nuxt server output at build time so the pre-deploy container does not depend on `packages/db/dist` being present in the runtime image.
- Region: `asia-southeast1-eqsg3a`; one replica; always on; no volumes.
- Custom domain: `lingora.bobbylin.top` with a Cloudflare CNAME to the Railway target and the Railway ownership `TXT` record, DNS-only initially. Test Cloudflare proxying with SSE before deciding whether to proxy.

## Access

The application currently exposes only these server routes:

- `GET /api/health` → `{"status":"ok"}`. Public and read-only; it does not call an AI provider.
- `GET /api/version` → `{"commit":"<sha>"}`. Public and read-only; it exposes only the public commit SHA from `RAILWAY_GIT_COMMIT_SHA` (falling back to `APP_COMMIT_SHA` for local smoke runs).

No remote AI, backup, or other protected `/api/*` route exists yet, so there is no unprotected remote route to verify. Local reading and review work without sign-in. When Better Auth and protected routes arrive with [CNS-1137](https://linear.app/bobbylin/issue/CNS-1137/gate-remote-features-with-better-auth-and-two-oauth-providers), every protected route must call `requireOwner` and reject unauthenticated or non-allowlisted identities with 401/403; there is no public signup.

## Secrets

Keep all configuration in Railway server-side service variables. Never commit values, prefix secrets with `NUXT_PUBLIC_`, pass them as build arguments to client code, or log them. The CI build deliberately injects placeholder server values and runs `pnpm check:client-bundle` to fail if any server-only value appears in the built client output or if a sensitive name uses the `NUXT_PUBLIC_` prefix.

| Railway variable | Purpose | Placeholder / note |
| --- | --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection string for accounts, sessions, backup metadata, usage, and migrations | Set in Railway; never commit the value |
| `BETTER_AUTH_SECRET` | Better Auth signing secret | `<random-secret>`; rotate by updating the secret and signing everyone out when compromised |
| `BETTER_AUTH_URL` | Stable public origin for auth callbacks/cookies | `https://lingora.bobbylin.top` (set in Railway) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub OAuth app for Better Auth | `<github-client-id>`, `<github-client-secret>` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth app for Better Auth | `<google-client-id>`, `<google-client-secret>` |
| `ALLOWED_EMAILS` | Default-deny owner allowlist | `<owner-email>`; server-side only |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` | Configurable OpenAI-compatible provider | `<provider-base-url>`, `<model>`, `<api-key>` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | Private Cloudflare R2 snapshot storage when backup is enabled | placeholders |
| `BACKUP_ENCRYPTION_KEY` | Backup encryption configuration once designed | placeholder; key recovery design remains open |

**Custody and rotation:** Bobby owns the Railway workspace, Neon organisation, Cloudflare zone, and GitHub repository, so he is the custodian of these credentials and the `RAILWAY_TOKEN` GitHub secret. Store recovery copies in his password manager. Use a Railway project token scoped to the production environment for GitHub Actions; if it is exposed or suspected exposed, delete it in Railway, create a new project token, update the GitHub `RAILWAY_TOKEN` secret, and inspect recent Railway deployments and GitHub workflow logs. Rotate OAuth, AI, Neon, and R2 credentials through their provider consoles, update Railway variables, and redeploy; revoke old values at the provider. Keep Neon and R2 roles least-privilege and scoped to the `lingora` project/bucket.

## Verification

After every deploy the deployment workflow automatically verifies the stable origin:

```bash
curl -fsS https://lingora.bobbylin.top/
curl -fsS https://lingora.bobbylin.top/api/health   # {"status":"ok"}
curl -fsS https://lingora.bobbylin.top/api/version  # {"commit":"<deployed-sha>"}
```

It retries briefly for DNS/deployment propagation and fails if `/api/version` does not match the successful `main` commit that triggered the deployment. `deployment-record.json` and the workflow job summary retain the commit SHA and Railway deployment ID for audit.

Before enabling tutor streaming, test SSE through `https://lingora.bobbylin.top` and Cloudflare proxy mode; if the proxy buffers or times out streams, keep the DNS record DNS-only (or use a subdomain that bypasses the proxy) and record the result here.

## Failure recovery and rollback

- **Failed CI check:** the Deploy workflow does not run; the stable URL keeps serving the previous deployment.
- **Failed build, pre-deploy migration, or Railway health check:** Railway keeps the previous healthy deployment serving the stable URL; the new deployment is marked failed and the workflow fails with its deployment ID. A failed pre-deploy deployment during provisioning left the prior successful deployment serving, confirmed by environment status and live health checks. Migrations run once before traffic; keep schema changes backward-compatible (expand/contract) so a failed deploy does not leave an unrecoverable change. The migration runner redacts `DATABASE_URL` from error messages.
- **Failed post-deploy verification:** if `/api/health`, `/`, or `/api/version` fails verification after a successful Railway deployment, `scripts/deploy.ts` automatically calls `deploymentRollback` for the previous successful Railway deployment, verifies the previous commit through `/api/version`, and then exits non-zero. If no previous successful deployment exists or rollback itself fails, the job fails with the deployment ID and error.

### Manual rollback to a previous deployment

1. Open Railway → project `lingora` → `web` service → Deployments and copy the ID of the last known-good `SUCCESS` deployment (its commit SHA is shown in the deployment).
2. In GitHub, run the **Deploy** workflow manually with the `deployment_id` input set to that ID. The rollback job calls `deploymentRollback`, verifies `/api/version` matches the target deployment's commit, writes `deployment-record.json`, and appears in the workflow summary. This is the documented way to redeploy the previous commit.
3. Alternatively, run locally with the same least-privilege project token:

   ```bash
   RAILWAY_TOKEN=<project-token> RAILWAY_SERVICE_ID=<service-id> \
     DEPLOY_URL=https://lingora.bobbylin.top \
     node scripts/deploy.ts rollback <railway-deployment-id>
   ```

4. As a last resort, use the Railway dashboard's Rollback action on the known-good deployment and confirm `curl -fsS https://lingora.bobbylin.top/api/version` shows its commit.

**Alert recipient:** Bobby Lin is the sole operator and receives GitHub Actions failure notifications, Railway deployment notifications, and Neon/Cloudflare account notifications. Apply the confirmed Railway $10/month hard usage limit and $5 soft alert in the Railway dashboard or CLI; enable Neon, R2, and AI provider usage alerts and hard limits in those consoles when those features arrive, and record the chosen limits here.

## Enabling checklist

- [x] Confirm the ADR-0012 baseline and Neon project choice.
- [x] Create the Railway project/service, configure build, start, health check, pre-deploy migration, region, replica, and domain, and connect `BobbyLin23/lingora` `main`.
- [x] Add the Cloudflare DNS records for `lingora.bobbylin.top` (DNS-only) and confirm Railway ownership/certificate verification.
- [x] Provision Neon project `lingora` and set `DATABASE_URL` and `BETTER_AUTH_URL` in Railway.
- [x] Verify the initial deployment serves `https://lingora.bobbylin.top`, `/api/health`, and `/`.
- [ ] Turn off the Railway native autodeploy toggle in service settings (the watch pattern `railway-autodeploy-disabled/**` currently causes native deployments to be skipped; observed during the first workflow deploy).
- [ ] Apply the Railway workspace usage limit ($5 soft / $10 hard).
- [x] Create the Railway production project token and add the GitHub secret `RAILWAY_TOKEN`.
- [x] Merge the deployment-pipeline changes to `main` and confirm the Deploy workflow triggers the exact SHA, runs the pre-deploy migration, verifies `/api/health` and `/api/version`, and records the deployment.
- [x] Confirm a failed pre-deploy deployment left the previous successful deployment serving the stable URL.
- [ ] Exercise the deployed rollback path.

## Local testing

Run the full repository checks (includes the client-bundle scan):

```bash
pnpm check
```

Run the deployment script tests (mocked Railway GraphQL plus local HTTP checks for exact-commit deploys, duplicate reuse, failed deploys, post-deploy rollback, manual rollback, and URL validation):

```bash
pnpm test:scripts
```

Smoke-test the built production server locally with a known commit:

```bash
pnpm build
PORT=3000 HOST=127.0.0.1 APP_COMMIT_SHA="$(git rev-parse HEAD)" node apps/web/.output/server/index.mjs
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS http://127.0.0.1:3000/api/version
```
