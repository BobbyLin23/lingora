# Lingora Technical Architecture — 24 December 2026 proposal archive

> **Historical archive — superseded.** This file preserves the full earlier architecture proposal, including its tables, citations, and proposed ADR-001–ADR-012 wording, exactly as it stood before approval on 24 December 2026. The current approved architecture is [ARCHITECTURE.md](ARCHITECTURE.md); the accepted decisions are [ADRs 0001–0012](../adr/README.md). Do not treat statements such as “stateless auth”, “no database in M1”, “Railway Postgres at M3”, or “Railway Buckets” below as current decisions.

---

# Lingora Technical Architecture

Status: **Proposed for review — design only.** No production implementation, deployment, or repository code is authorized by this document.

Date: 2026-12-24  
Scope: personal-first, text-first PWA; optional sync; future voice and public readiness.

Sources used:
- [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) (approved)
- [Research: Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b) and [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf), linked from [Research](https://app.notion.com/p/4401bd17ad888156956cd634cb3e352d)
- [Accepted prototype v2](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1)
- [Information architecture and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1)
- Public documentation and pricing checked 2026-12-24; links appear in the relevant sections.

## Recommendation

**Build the MVP as one Nuxt 4 PWA with Nitro server routes on Railway, with learner data owned by the device.** The server exists to gate access and call AI providers; it is not the learning system of record.

- **MVP topology:** one always-on Node service on Railway Hobby in Singapore (`asia-southeast1`). No separate Go service, Mastra server, Postgres instance, Redis, or object bucket is needed.
- **Device state:** IndexedDB stores sources, expressions, drafts, attempts, decisions, XP, and settings. A pure TypeScript core owns the deterministic review policy and clock. The client works offline for reading, reviewing, and inspecting history.
- **Auth:** Better Auth runs inside Nitro. In the MVP it uses stateless cookie sessions with one OAuth provider and an allowlisted owner email. The owner signs in only for remote AI calls; local data remains usable offline. Move to database-backed sessions, passkeys, and optional sync at M3.
- **AI:** Mastra is imported as a server-only library inside Nitro. It organizes task agents, prompts, structured outputs, provider routing, and later evals. Mastra memory and Mastra storage are not used in the MVP because the learner's history stays on the device and only minimal excerpts are sent per request.
- **Streaming:** tutor prose streams over same-origin `POST` + Server-Sent Events backed by a `ReadableStream`. Explanations, scenarios, and review judgments use validated JSON; the review verdict is never treated as valid until schema validation completes.
- **Later data plane:** at M3, add Railway Postgres in the same project and region for Better Auth sessions, an append-only sync event log, a usage ledger, and push subscriptions. Add private Railway Buckets only when media arrives. Add a worker only when background jobs or voice need one; write it in TypeScript first and introduce Go only for a concrete media/voice workload.
- **Cost baseline:** Railway Hobby is $5/month including $5 of usage credits; Railway's December 2026 measurements put small Node + Postgres apps at roughly $2–4 of monthly usage, so the MVP and early sync should fit inside or near the included credit. AI usage and voice minutes are separate variable costs and need hard caps.

### Decisions at a glance

| Question | MVP recommendation | Later option / trigger |
| --- | --- | --- |
| Service boundaries | One Nuxt/Nitro modular monolith | Extract worker at M2/M3; Go only for media/voice if needed |
| Auth | Better Auth stateless cookie, single allowlisted OAuth owner | Postgres sessions + passkeys/magic link when sync arrives; organizations only for shared workspaces |
| Local storage | IndexedDB (Dexie) + pure TS domain core + JSON export | OPFS for large local media; optional sync snapshot cache |
| Optional sync | Not in MVP | M3 event-log sync via Postgres; immutable events append, mutable docs LWW with conflict copy |
| Database | None | Railway Postgres at M3; Neon only if branching/scale-to-zero becomes valuable |
| Object storage | None | Private Railway Bucket at M2/M3 for media and opt-in recordings |
| Streaming | Same-origin POST SSE for tutor text; JSON for structured tasks | WebRTC for live voice at M2 |
| Background jobs | None; scheduler is local and deterministic | Postgres-backed queue + small worker/cron at M2/M3; no Redis initially |
| AI provider keys | Server-held managed key; provider-side hard cap | Task routing, fallback, BYOK vault/pass-through, OpenAI-compatible gateways, local models |
| Voice | Deferred | Provider Realtime over WebRTC with ephemeral client secret minted by Nitro; separate evidence track |
| Deployment | Railway Hobby, Singapore, one project | Pro at public launch for scheduled backups/PITR and more replicas |
| Cost controls | Provider budget cap + request limits + one concurrency slot | Server usage ledger, per-user quotas, BYOK, voice minute caps |

## Product constraints the architecture must preserve

The approved PRD and both research reports settle several rules that shape the design more than framework choice does:

1. **The return visit is the product.** Bobby saves an expression from something he read, discusses or retells it, then returns at least 24 hours later to a new situation where the target expression is hidden. He writes before feedback, and the app explains what changes next.
2. **The scheduler is deterministic and inspectable.** Local rules own the clock and interval changes. The model may propose a judgment with a quoted span and reason, but it does not decide dates, XP, or learner-visible outcomes on its own.
3. **Valid alternatives are not errors.** Appropriate independent use extends the gap; help produces an earlier retry; a valid paraphrase leaves target recall inconclusive; skipped items and provider failures leave learning state unchanged. Drafts survive failures.
4. **Local-first is about ownership, not isolation.** Learning history lives on the device by default; cloud sync is optional. Turning sync off does not stop remote AI calls. The UI must show which provider receives which excerpt, minimize what is sent, and let Bobby inspect and delete data.
5. **Writing evidence is not speaking evidence.** Text-only results cannot establish spoken fluency. Voice arrives later as a separate track.
6. **The MVP is one provider, text only.** Live voice, media imports, cloud sync, integrations, and social features are explicitly deferred. The stack must leave clean seams for them without building them now.

The prototype and IA add concrete expectations: the installed PWA must reopen to local state and explain why one review is due; drafts and attempts must survive request failure; source and prior notes must stay hidden during recall; the visual app shell must not depend on server-rendered personal data.

### Stated stack preference

Bobby selected **Nuxt, Go, Railway, Mastra, and Better Auth**. The PRD treated these as preferred technologies, and the later research left topology open. This document keeps the useful parts and delays components that do not yet earn their operational cost. Specifically, it recommends **deferring Go** and using Mastra and Better Auth as in-process Nuxt/Nitro libraries rather than standalone services.

## Evaluation of the proposed stack

| Technology | Recommended role | In MVP? | Main reason |
| --- | --- | --- | --- |
| Nuxt 4 + Nitro | PWA frontend, same-origin API, auth/AI gateway | Yes | One codebase and one deployable; server routes return streams; mature PWA module; Node server fits Railway |
| Go | Optional private worker / media / voice gateway | No | No MVP workload needs a second runtime, deployment, and auth boundary; revisit for long media/stt jobs or measured concurrency limits |
| Mastra | Server-only AI task library inside Nitro | Yes, as a library | Useful agents, structured output, model routing, and later evals; standalone server and memory are unnecessary weight now |
| Better Auth | Auth handler inside Nitro | Yes, stateless gate | Official Nuxt/Nitro integration; stateless cookie mode avoids a database in MVP; DB sessions and passkeys fit the M3 sync step |
| Railway | Hosting for web, later Postgres/Bucket/worker | Yes, Hobby in Singapore | Always-on service fits SSE and voice; predictable small-app cost; Postgres, private network, cron, and S3-compatible buckets live in one project |

### Nuxt

Nuxt 4 fits the product because the core screens are a personal SPA backed by a few authenticated server endpoints. Setting the app shell to client rendering (`ssr: false`, or client-only personalized routes) keeps personal content out of server-rendered HTML and service-worker navigation caches. Server routes still exist in the Nitro output and can return a `ReadableStream`, which is enough for SSE without a separate API server.

Use `@vite-pwa/nuxt` for the manifest and Workbox service worker. The old `@nuxtjs/pwa` module targets Nuxt 2 and should not be used. Configure the manifest with `display: "standalone"` so iOS treats the installed app as a Home Screen web app, and cache only the static app shell. Never cache `/api/*`, auth responses, AI streams, or article content in the service worker.

Nuxt's main trade-off is that it couples UI build and API runtime into one process. For a solo personal app that is an advantage: one deploy, one origin, no CORS, one session cookie. Keep framework-specific code at the edges so the domain and AI packages remain plain TypeScript.

References: [Nuxt server engine and streaming](https://nuxt.com/docs/4.x/guide/concepts/server-engine), [Nuxt Docker/Node deployment](https://nuxt.com/deploy/docker), [@vite-pwa/nuxt](https://github.com/vite-pwa/nuxt), [PWA storage and SSR caching notes](https://www.pwa.live/learn/nuxt-pwa).

### Go

Go is a good fit for long-lived binary services, stream and media processing, and high-concurrency network plumbing, but the MVP has none of those workloads. Review scheduling is local; AI calls are low-volume single-user requests; sync at M3 is simple CRUD plus append-only pulls handled comfortably by Nitro and Postgres.

Adding Go now would create a second toolchain and deploy target, duplicate session verification or leak auth into a shared database lookup, add service-to-service networking and tracing, and complicate local development. That cost buys nothing the first release needs.

Keep Go as a deliberately planned option for **M2/M3 media and voice**: audio transcription, ffmpeg normalization, subtitle extraction, self-hosted speech models, or a dedicated realtime gateway if provider-direct audio is insufficient. If adopted, it should be a private Railway service in the same project, consuming Postgres-backed jobs (River is a good fit for transactional Go jobs on Postgres) and never acting as the public auth boundary. Revisit only when a measured workload exceeds what a TypeScript worker on Railway handles.

### Mastra

Mastra provides TypeScript agents, typed structured output, a model router across providers and OpenAI-compatible gateways, workflows with resumable state, memory, storage, evals, and observability. It can run as a standalone Hono server or be imported into an existing Node application. Its Node requirement is Node.js 22.13 or newer, which aligns with modern Nuxt deployments.

Use only the **in-process core** in the MVP: define tasks and agents in `packages/ai`, validate outputs with Zod, and call them from Nitro routes. Do not deploy Mastra's generated server or use its Hono adapter; Nitro already owns routing, auth, cookies, and SSE. Do not configure Mastra memory or Postgres storage in the MVP. Mastra's memory would become a second, server-side copy of learner history that conflicts with local-first ownership, privacy minimization, and deletion.

Mastra's model router and structured-output APIs are the main reasons to use it now. They make task-based provider routing and later fallbacks much easier than hand-rolling provider adapters. Keep all Mastra imports confined to `packages/ai` behind small task functions so the framework can be upgraded or replaced without touching Vue or Nitro routes. Add Mastra workflows/evals later for prompt regression checks and multi-step voice/report orchestration only if those jobs actually run server-side.

References: [Mastra deployment overview](https://mastra.ai/docs/deployment/overview), [server adapters](https://mastra.ai/docs/server/server-adapters), [memory overview](https://mastra.ai/docs/memory/overview), [storage overview](https://mastra.ai/docs/storage/overview), [model providers](https://mastra.ai/docs/getting-started/model-providers), [structured output](https://mastra.ai/docs/agents/structured-output).

### Better Auth

Better Auth is a TypeScript auth library with built-in email/password and social providers plus plugins for passkeys, magic links, email OTP, organizations, and access control. It has an official Nuxt integration: mount `auth.handler` on a catch-all Nitro route and protect server routes with `auth.api.getSession`.

The MVP should not introduce a database solely for auth. Better Auth supports **stateless session management** with no database: session data lives in a signed/encrypted cookie (JWE with refresh) and OAuth account state can be kept in an encrypted cookie. With a single OAuth provider and an `ALLOWED_EMAIL` check on every protected request, this is a small, secure gate for one owner. Passkey, magic-link, and email-OTP plugins need database-backed state, so they wait for the M3 Postgres step. Organizations and role-based access also wait until shared or public workspaces exist.

Trade-offs: stateless sessions cannot be revoked server-side before cookie expiry, and user/session records are not queryable. For a single personal owner this is acceptable if cookie lifetime is modest (for example 7 days with refresh while active), the OAuth app is restricted, and every protected route verifies the allowlisted identity. Once sync introduces Postgres, switch to database sessions, add passkeys/magic link, enable rate-limit storage in Postgres, and keep the same `/api/auth/*` route and UI.

References: [Better Auth Nuxt integration](https://better-auth.com/docs/integrations/nuxt), [stateless session management](https://better-auth.com/docs/concepts/session-management), [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql), [rate limiting](https://better-auth.com/docs/concepts/rate-limit), [organization plugin](https://better-auth.com/docs/plugins/organization).

### Railway

Railway is the best fit for a solo project that wants one place for a Node service and its future data plane. The live pricing page (checked 2026-12-24) lists:

- **Free:** $0/month with $5 usage credits, but container services sleep after 5–10 minutes without outbound traffic and wake on the next request; cold starts and possible initial 502s make this unsuitable for reliable SSE and voice.
- **Hobby:** $5/month including $5 of monthly usage credits, always-on services, up to 48 vCPU/48 GB per service, six replicas, 100 GB ephemeral disk, and 7-day logs.
- **Usage rates:** memory about $10/GB-month, CPU about $20/vCPU-month, volumes $0.15/GB-month, service egress $0.05/GB, object storage $0.015/GB-month with free bucket egress.
- **Measured small apps (December 2026):** Express API + Postgres used $2.12/month of resources; Next.js server-rendered + Postgres used $3.13/month. Both fit inside Hobby's included $5 credit, so the plan bill was $5.
- **Regions:** US West, US East, EU West (Amsterdam), and Southeast Asia (Singapore, `asia-southeast1-eqsg3a`). Pick Singapore for a user in Asia/Shanghai and keep the database and worker in the same region.
- **Backups:** Hobby can restore existing snapshots, but scheduled/manual volume backups and point-in-time recovery are Pro features. On Hobby, take logical `pg_dump` backups with a cron service to a bucket if cloud data matters; upgrade to Pro ($20/month including $20 usage) before public launch.

Railway's trade-offs are weaker backup/observability tooling on Hobby and usage-based billing that needs a hard limit set. Set a workspace usage alert and hard limit. Alternatives: Neon offers branching and scale-to-zero for Postgres but adds a second vendor; Cloudflare Workers/R2 are attractive at global edge scale but complicate Node/Mastra streaming and voice; Fly.io gives more control but more ops. Railway remains the simplest fit until public traffic justifies more.

References: [Railway pricing](https://railway.com/pricing), [regions](https://docs.railway.com/deployments/regions), [backup guidance](https://docs.railway.com/guides/postgres-backups-restores), [storage buckets](https://railway.com/features/storage-buckets), [cron jobs](https://docs.railway.com/guides/cron-jobs), [private networking](https://docs.railway.com/networking/private-networking).

## Architecture

### System diagram

The solid boxes exist in the MVP. Items marked `[M2]` or `[M3]` are planned seams, not MVP work.

```text
┌──────────────────────── Browser / installed PWA (Nuxt 4 + Vue) ───────────────────────────┐
│                                                                                            │
│  App shell: Home · Library/Reader · Tutor · Review · Insights                              │
│  packages/core (pure TS): schemas · review policy · clock · outcome mapping · XP           │
│                                                                                            │
│  IndexedDB (Dexie)                                Service worker                            │
│  sources · expressions · conversations            app shell + static assets only            │
│  attempts · judgments · decisions · XP            never /api/* or private article content   │
│  drafts · settings                                [device is system of record in MVP]       │
└───────────────────────────────┬────────────────────────────────────────────────────────────┘
                                │ HTTPS, same origin
                                │ JSON for structured tasks; POST + SSE for tutor text
                                ▼
┌──────────────────────── Railway project · asia-southeast1 (Singapore) ────────────────────┐
│                                                                                            │
│  Nuxt / Nitro service  (one Node container, always on with Hobby)                          │
│  ├─ /api/auth/*    Better Auth (MVP: stateless cookie + allowlisted OAuth owner)           │
│  ├─ /api/ai/*      owner guard → task gateway → Mastra library (agents, schemas, routing)  │
│  ├─ /api/voice/*   [M2] mint short-lived provider Realtime client secret                   │
│  └─ /api/sync/*    [M3] pull/push events · usage ledger · devices                          │
│            │                                  │                                             │
│            │ [M3] private network            │ server-held key (MVP) / BYOK vault [later]   │
│            ▼                                  ▼                                             │
│  ┌───────────────────────┐        ┌─────────────────────────────────────┐                   │
│  │ Railway Postgres [M3] │        │ Model provider(s)                   │                   │
│  │ Better Auth sessions  │        │ OpenAI · Anthropic · Google ·       │                   │
│  │ sync event log        │        │ OpenAI-compatible gateway · local   │                   │
│  │ usage ledger · pushes │        └─────────────────────────────────────┘                   │
│  │ (not learner truth)   │                                                                  │
│  └───────────────────────┘        ┌─────────────────────────────────────┐                   │
│                                   │ Railway Bucket [M2/M3] · private S3 │                   │
│  ┌───────────────────────┐        │ media · audio · opt-in recordings   │                   │
│  │ Worker / cron [M2/M3] │───────▶│ signed URLs · retention policy      │                   │
│  │ TS first; Go optional │        └─────────────────────────────────────┘                   │
│  │ push · media · voice  │                                                                  │
│  └───────────────────────┘                                                                  │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Service boundary rules

The only hard architectural boundary in the MVP is **device versus server**. Everything inside Nitro is a module in one process.

| Module | Runs in | Owns | Must not own |
| --- | --- | --- | --- |
| `apps/web` | Browser + Nitro | UI, PWA shell, routes, auth handler, AI gateway, request validation | Review scheduling rules; provider secrets in client code |
| `packages/core` | Browser, Nitro, tests | Zod schemas, IDs, clock abstraction, review policy, gap/decision rules, XP rules, sync event shapes | Network, database, IndexedDB, framework imports |
| `packages/ai` | Nitro only | Mastra agents/tasks, prompt versions, output schemas, provider/task routing, prompt-leak checks | Learner history, scheduling decisions, long-term memory |
| `packages/db` (M3) | Nitro, worker | Drizzle schema, migrations, sync/usage repositories | Tutor business logic |
| `services/worker` (M2/M3+) | Private Railway container | Jobs, push delivery, media/transcription, report generation | Public ingress or source-of-truth data |

This split lets the same `packages/core` code run in the browser to schedule a review and on the server to validate a request or test a policy. Keep it free of I/O and inject `now`/timezone so tests are deterministic.

## Data architecture

### Local storage is the MVP system of record

Use IndexedDB through a thin typed wrapper (Dexie is a good fit) with a versioned schema and migrations. Avoid localStorage for anything beyond trivial UI preferences. Keep article text and structured records in IndexedDB for the text MVP. Large binaries (audio, video, PDFs) are deferred; when they arrive, put blobs in OPFS or fetch them from object storage on demand and keep only metadata and small cached excerpts in IndexedDB.

Request persistent storage with `navigator.storage.persist()` after the app is installed and show storage health subtly in settings. On iOS 17+, WebKit supports the Storage API and grants persistence heuristically, favoring Home Screen web apps. Installed Home Screen apps are exempt from Safari's seven-day script-writable storage cap, but they remain subject to storage-pressure eviction and user clearing; a Safari tab is not exempt. Also note that an installed iOS web app has a separate storage container from Safari and from another copy of the app, so onboarding should ask Bobby to install first and sync must handle an empty second copy gracefully.

Because no browser grants an absolute durability guarantee, the MVP must provide **versioned JSON export/import** (single file containing sources, expressions, attempts, decisions, and settings). Optional cloud backup at M3 is the stronger safety net. Do not rely on the service worker for data; it caches only the shell and assets. References: [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [PWA storage on iOS](http://progressivewebapps.com/platforms/ios-safari).

### Local data model

All IDs are client-generated UUIDv7 (sortable, offline-safe). All timestamps are UTC ISO strings; the UI renders in the user's IANA timezone. Avoid storing derived due dates without the inputs and policy version that produced them.

| Store | Purpose | Key fields | Mutability |
| --- | --- | --- | --- |
| `sources` | Pasted article, Markdown, or personal writing | `id`, `title`, `kind`, `text`, `contentHash`, `readingPosition`, `createdAt`, `updatedAt` | Mutable; LWW on sync with conflict copy if concurrent edits |
| `expressions` | Saved phrase, sense, explanation, origin | `id`, `surface`, `normalized`, `sense`, `plainMeaning`, `examples`, `zhHelp`, `sourceId`, `sourceSentence`, `anchor`, `createdAt`, `updatedAt` | Mutable annotations; keep original sentence |
| `conversations` | Tutor thread(s) anchored to a source or selection | `id`, `sourceId`, `expressionId?`, `createdAt`, `updatedAt` | Mutable metadata; messages append |
| `messages` | Tutor/tutee turns and correction cards | `id`, `conversationId`, `role`, `content`, `correction?`, `status` (`streaming`/`complete`/`failed`), `provider`, `model`, `requestId`, `createdAt` | Append-only once complete; edits add events |
| `reviewItems` | Learning item projection for an expression/sense | `id`, `expressionId`, `policyVersion`, `gapIndex`, `dueAt`, `state`, `lastDecisionId`, `createdAt` | Derived projection; rebuildable |
| `scenarios` | Hidden-target writing prompt for a review | `id`, `expressionId`, `situation`, `question`, `sampleAnswer` (private), `suggestedLength`, `promptVersion`, `leakCheck`, `createdAt` | Immutable once shown; leaked/rejected prompts marked invalid |
| `attempts` | One frozen response to a scenario | `id`, `reviewItemId`, `scenarioId`, `draft`, `hintSequence`, `sourceOpened`, `submittedAt`, `status` (`judging`/`judged`/`failed`/`invalid`) | Immutable once submitted; retries reuse `id` |
| `judgments` | Model-suggested outcome and evidence for an attempt | `id`, `attemptId`, `rawOutcome`, `outcome`, `quotedSpan`, `reason`, `confidence`, `provider`, `model`, `promptVersion`, `createdAt` | Append-only; overrides/corrections are new records |
| `decisions` | Local policy result derived from an attempt | `id`, `attemptId`, `policyVersion`, `previousGapIndex`, `nextGapIndex`, `nextDueAt`, `reasonCode`, `reasonText`, `createdAt` | Append-only; recomputable from events |
| `xpEvents` | Completion reward ledger | `id`, `attemptId` (unique), `amount`, `reason`, `createdAt` | Append-only; one reward per attempt |
| `settings` | Theme, tutor behavior, provider/consent preferences, timezone, install/persistence state | `key`, `value`, `updatedAt` | Mutable; LWW |
| `syncMeta` / `outbox` | Device id, cursors, pending sync ops (M3) | `deviceId`, `lastPulledSeq`, `clientOpId`, `entityType`, `payload`, `createdAt` | Local meta; outbox rows clear after push |

Events that change learning state are stored immutably as attempts/judgments/decisions/XP rows; overrides and corrections append new records rather than mutating the original judgment.

`reviewItems` is a **projection**, not independent truth. It contains `gapIndex`, `dueAt`, `lastDecisionId`, and `state`. Keep decision records and attempt history so the UI can explain why a date changed and so a corrected history can be replayed. Never rewrite an old decision when policy changes; recompute projections from immutable events using the stored policy version, or append a new decision explaining the recalculation.

### Deterministic domain core and review policy

`packages/core` implements a pure state machine. The model supplies a **suggestion**; core code validates and decides. Define policy in one versioned module:

```text
policy.v1 (proposed defaults; all values configurable)
initialGap: 1 day (first due 24h after save)
gap ladder after independent use: 1 → 3 → 7 → 14 → 30 → 30 days
independent appropriate use (no hint, no leak): advance one gap
any hint/cue before submitting, source opened, or answer revealed: assisted
  → record assistance, rebuild from first gap (1 day)
clear misuse / explicit "I can't recall": clear miss
  → explain/recast, rebuild from first gap (1 day), offer repair without counting it as delayed success
valid paraphrase or ambiguous judgment: inconclusive
  → preserve gap level, different situation next time (retry interval TBD: research says 1 day; prototype v2 says 2 days)
skip: unchanged, stays due
provider failure / timeout: no attempt recorded, unchanged, draft preserved, retry same request
```

The interval for an inconclusive result conflicts between sources: the Learning Methodology Report says next day, while the accepted prototype shows "Change the prompt in 2 days." Treat this as a policy value to confirm before implementation, not an architectural fork. The policy lives in `packages/core` and each decision stores `policyVersion` plus the input outcome so it remains inspectable.

Draft and attempt lifecycle:

1. When a scenario is displayed, persist `scenarioId` and the moment the item became due. Do not show the source article or earlier tutor notes during recall.
2. Autosave the draft text on input into the attempt's local draft state. A draft is not an attempt until submission.
3. On submit, freeze `submittedAt`, draft text, hint flags, and exposure flags in one IndexedDB transaction. Reject submissions with an empty draft or missing scenario.
4. Call the judge endpoint with the frozen payload and a stable `requestId` derived from `attemptId`. While in flight, the attempt is `judging`.
5. On success, validate the structured outcome on the client, append the judgment and decision, update the projection, and award completion XP in a transaction with a unique constraint on `attemptId`.
6. On provider failure, mark the review call failed without creating an outcome or moving the due date. Keep the frozen draft editable for retry; reuse the same `attemptId` so a late duplicate response cannot create a second attempt or extra XP.

This mirrors the PRD's rule that a failed AI request preserves the draft and never counts as a failed exercise.

### PWA shell and offline behavior

- Manifest: `display: "standalone"`, `start_url: "/"`, scope `/`, maskable icons, theme/background colors matching the accepted Amp-inspired design.
- Service worker: precache the app shell and static assets; exclude `/api/*` from runtime caching; show a local "You're offline" state for remote calls while keeping reading, review history, and exports fully usable.
- Update strategy: prompt to refresh or update on next navigation rather than forcing reload mid-review. Do not auto-reload inside a draft.
- Draft safety: debounced IndexedDB writes; flush on `visibilitychange`; on reload restore the route, draft, and observed state exactly.
- Install prompt: encourage installation before first review so iOS uses standalone storage semantics; display the install state in settings.

## AI layer and request contracts

### Tasks, not a general assistant

`packages/ai` exposes a small set of task functions. Each task declares its input schema, output schema, prompt version, timeout, token limit, and provider route.

| Task | Mode | Input (minimal) | Output | Notes |
| --- | --- | --- | --- | --- |
| `explainSelection` | Non-streaming JSON | Selected phrase, sentence, optional surrounding paragraph, UI language preference, level hint | Plain-English meaning, simpler example, optional Chinese explanation, 1–2 sense contrasts | Only excerpts explicitly selected or needed for sense; cache result with expression locally |
| `scenario` | Non-streaming JSON | Expression, sense, source domain (not full article unless needed), recent scenario themes | `title`, `situation`, `question`, `suggestedLength`, `reason`, `contexts` | Must not contain target expression or obvious morphological leak; validate and ask for a replacement on leak |
| `tutorReply` | Streaming text + final structured correction | Selected passage or recent chat turns (bounded), task mode (`discuss`, `retell`), level, coaching style | Streamed natural reply; optional correction object `{original, suggestion, why}` | Default natural recast; user can inspect or dismiss; corrections are not scores |
| `judgeReview` | Non-streaming structured JSON | Target expression + intended sense, hidden scenario, frozen draft, source sentence if needed | Outcome enum, quoted evidence span, short reason, confidence, needsManual flag | Schema-validated; local rules map outcome + hint flags to interval; never computes dates or XP |
| `generateScenario` (part of `scenario`) | Non-streaming JSON | Same as scenario; used when a new situation is needed after inconclusive/assisted results | Same as scenario | May run ahead of time while online; store locally so review works offline |

Review-scenario prompt hygiene:

- The scenario must be a fresh problem, not a paraphrase of the original sentence or a list of near-synonym cues.
- Run deterministic checks before showing: target surface form and normalized variants absent from visible text; no source title quoted verbatim; optional model self-check field confirmed.
- Keep a private sample answer inside the scenario record for later comparison, never displayed before submission.
- If a leak is detected, discard the scenario, generate a replacement once, and if that fails fall back to a hand-authored neutral prompt template rather than showing a leak.
- `judgeReview` returns an outcome and evidence, not an interval. The local policy derives `assisted` whenever any hint was used, even if the model calls the answer independent. The code should reject inconsistent combinations (for example, target absent and outcome `independent` without an accepted alternative).

### Prompt and memory boundary

The client assembles the context for each request from local data and a bounded, explicit selection of excerpts. Server routes do not load learner history from anywhere; they validate the payload, enforce limits, call the provider, and return the result. This keeps Mastra's memory, server sessions, and any server database out of the learner's authoritative history.

Show the provider, model, and exact excerpt in the request preview or a clear settings panel the first time a remote call is made, and let Bobby disable remote AI per task or globally. Turning off cloud sync must not be presented as making AI local. When local models are added later (for example Ollama behind an allowlisted URL), switching from local to remote processing requires explicit permission.

### Provider routing and keys

MVP:

- One managed provider key stored as a Railway service variable (`AI_PROVIDER_API_KEY`). Never prefix a secret with `NUXT_PUBLIC_`, never import it in client code, and never return it in errors or logs.
- Use Mastra's model router or provider SDKs behind the task functions. Choose one capable general text model plus optional smaller model only if measured; avoid routing complexity before there is data.
- Set a hard monthly budget in the provider dashboard, a per-request max output token limit, a request timeout, body-size limits, and a single in-flight tutor/judge request per session. Reject oversized inputs rather than silently truncating source text.
- Record token usage and cost metadata locally per request. Do not log prompt or response bodies in production by default; log request id, task, provider, model, latency, token counts, and error class only.

Later (M3+):

- A server-side task routing table selects provider/model per task with ordered fallback and per-task budgets. Secrets are either server-held managed keys, per-user encrypted keys (envelope encryption with a key from the deployment secret store), or pass-through BYOK sent per request and never persisted. Prefer pass-through or encrypted vault over plaintext storage; document that browser-side storage of provider keys is not secure against XSS.
- Support OpenAI-compatible gateways and local models only through an **operator-configured allowlist** of base URLs. Do not accept arbitrary provider URLs from the browser; that is an SSRF and data-exfiltration risk.
- Keep a provider abstraction in `packages/ai`; Mastra's model router covers the common case, but task functions are the stable contract used by routes and tests.

### Streaming protocol

Tutor replies benefit from progressive text. Explanations, scenarios, and review judgments are short structured objects; showing partial JSON as truth invites bugs, so keep them non-streaming with a clear loading state.

For `POST /api/ai/tutor` (or similar), return `text/event-stream` from a Nitro handler:

```text
event: delta
data: {"text":"Right, they couldn't check orders "}

event: delta
data: {"text":"at scale. What did they automate first?"}

event: correction
data: {"original":"in scale","suggestion":"at scale","why":"Use 'at scale' for operating in large volumes."}

event: usage
data: {"requestId":"...","inputTokens":412,"outputTokens":63,"costMicros":480}

event: done
data: {"requestId":"..."}
```

Implementation rules:

- Send `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, and `X-Accel-Buffering: no`; disable response compression for this route. Add a comment heartbeat if provider silence can exceed proxy idle timeouts.
- Read the request body before starting the stream so validation errors return normal JSON error envelopes. Mid-stream failures emit an `error` event and mark the assistant message incomplete; the client keeps partial text as non-authoritative and offers retry with a new `requestId`.
- Propagate client disconnect through `AbortSignal` to the provider request to stop token spend. Enforce a hard server-side timeout even if the client stays connected.
- Validate every chunk/event on the client; finalize the message in IndexedDB only on `done`. For review judgment, there is no stream: validate the complete JSON response against the Zod schema before writing a judgment or decision.
- Use `requestId` (client-generated per call) in logs and, once Postgres exists, in the usage ledger for idempotency. No WebSocket infrastructure is needed for text.

## Authentication, security, and privacy

### MVP: single-owner stateless gate

- Better Auth mounted at `/api/auth/[...all].ts` via Nitro handler, using one OAuth provider (Google or GitHub; decide in open questions) and `BETTER_AUTH_URL` / trusted origins set to the Railway custom domain.
- Configure stateless sessions: signed/encrypted JWE cookie, `HttpOnly`, `Secure`, `SameSite=Lax`, sensible lifetime (about 7 days) with refresh while active. No database.
- `requireOwner(event)` helper calls `auth.api.getSession` and verifies the authenticated email equals `ALLOWED_EMAIL` on every protected endpoint. The allowlist is checked on the server, not just at callback. Unauthenticated or non-owner requests receive 401/403; the UI offers a sign-in action and keeps local screens usable.
- Rate-limit AI endpoints in the Nitro process (per session/IP) with conservative concurrency and payload limits; rely on provider-side hard spend caps as the backstop. Do not build custom password auth, token issuance, or email sending.
- Protect against request forgery with same-origin cookies, Better Auth trusted origins, and no cross-site credentialed CORS. Use a strict CSP and sanitize Markdown rendering (no raw HTML from pasted content).

### M3: database-backed accounts for sync

- Add Railway Postgres and Better Auth's Postgres adapter. Keep the same `/api/auth/*` mount and client; migrate users/sessions; add passkeys and/or email magic link as the primary sign-in, with OAuth retained.
- Store sessions in Postgres; use short cookie cache only where revocation delay is acceptable, and disable cache for sensitive operations. Turn on Better Auth rate limiting backed by Postgres.
- Each sync row carries `user_id`; every query filters by session user. For public multi-user workspaces later, use the organization plugin or a lightweight membership table; for a single-user personal app, per-user ownership is sufficient.
- Account deletion cascades auth records, sync events, usage ledger entries, devices, push subscriptions, and object-prefix deletion with a clear confirmation. Provide full export before deletion.

### Privacy boundaries

- Local data stays local unless sync is enabled. Remote AI sends only the bounded excerpts shown in the request summary; no background corpus upload.
- Do not persist prompts or responses server-side in the MVP. Later usage metering stores token counts and model metadata, not content. If error diagnosis needs samples, make it opt-in and redact.
- Treat pasted article text as untrusted input. Agents have no tools in the MVP, so prompt injection cannot trigger external actions; when tools/integrations/MCP arrive, require explicit permissions and approvals.
- If full-content encrypted backup is wanted later, encrypt on the client before upload and keep AI excerpts as a separate, explicitly consented flow. Server-readable sync is simpler for search/reports; decide in open questions.

## Later data plane: Postgres, sync, and object storage

### Database

When sync or server reminders arrive, add **Railway Postgres** in the same project and region. Keep the server database minimal and derived where possible; the device remains capable of working fully offline.

Proposed schema (Drizzle migrations):

- Better Auth tables: `user`, `session`, `account`, `verification`, and later `passkey`.
- `devices(id, user_id, label, last_seen_at, created_at)`.
- `sync_events(seq bigserial primary key, user_id, device_id, client_op_id, entity_type, entity_id, op, payload jsonb, client_ts, server_ts)` with unique `(device_id, client_op_id)` and index `(user_id, seq)`. This is an append-only transport log, not a domain model.
- `sync_snapshots(user_id, cursor, payload jsonb, created_at)` optional compaction later if event volume grows.
- `ai_usage(id, user_id, request_id unique, task, provider, model, input_tokens, output_tokens, cost_micros, created_at)`; no prompts or completions.
- `push_subscriptions(id, user_id, device_id, endpoint, keys jsonb, created_at, revoked_at)` for Web Push.
- `media_assets` and `jobs` only when media/workers exist.

Choose Railway Postgres over SQLite-on-volume because Better Auth's adapter, backups, concurrent connections, and future public multi-user use are straightforward. Choose it over Neon for MVP simplicity and single-vendor billing; Neon becomes reasonable if branching, scale-to-zero compute, or multi-region replicas matter.

### Optional sync protocol

Keep sync boring and inspectable; do not add a CRDT library until conflicts prove painful.

1. Each device writes local mutations as immutable events in an outbox (for example `attempt_recorded`, `decision_recorded`, `xp_awarded`, `expression_saved`, `source_updated`, `conversation_upserted`, `settings_updated`) with client-generated IDs and `client_op_id`.
2. `POST /api/sync/push` sends batches; server deduplicates by `(device_id, client_op_id)`, appends to `sync_events`, and returns the new cursor. Enforce ownership and schema size limits.
3. `GET /api/sync/pull?cursor=` returns events after the cursor in sequence order. Client applies idempotently and stores the new cursor in one local transaction with its own outbox clear.
4. Conflict rules by entity:
   - **Append-only events** (attempts, judgments, decisions, XP, review logs): no conflict; merge by ID. XP has a unique constraint on `attempt_id` to prevent double awards across devices.
   - **Mutable documents** (source text, notes, conversation edits, settings): last-writer-wins by `updatedAt` with `deviceId` tie-break; if two devices changed a large text body within a short window and versions differ from the base, keep the losing version as a visible conflict copy rather than silently discarding it.
   - **Deletes:** tombstones with `deleted_at` so a delete propagates; retention purge later.
5. Triggers: app foreground, after local mutation (debounced while online), `online` event, manual "Sync now", and sign-in. Do not depend on Background Sync because iOS Safari/WebKit does not implement it for PWAs.
6. During a due review, sync can run, but the UI still hides sources and prior notes. Syncing does not expose content in notifications or cached pages.

Sync runs inside Nitro initially. If event volume or long-poll workloads ever justify a Go sync service, extract it behind the same authenticated API; do not start there.

### Object storage

No object storage in the MVP. Pasted text and Markdown live in IndexedDB and optionally in Postgres rows/events at M3. Add **Railway Buckets** (private, S3-compatible) when audio/video/PDF/EPUB imports or voice recordings arrive:

- Key layout: `u/{userId}/{kind}/{sha256}.{ext}`; store metadata (`media_assets`) in Postgres.
- Upload via presigned PUT or server route; download via short-lived presigned GET. Buckets are private; never expose public objects.
- Set per-object retention and deletion jobs; audio recordings default off and require explicit consent per PRD.
- Railway pricing is $0.015/GB-month with free bucket egress; uploading from a Railway service to the bucket counts as service egress at $0.05/GB, so keep direct browser uploads where possible. Cloudflare R2 is the alternative if cross-vendor backup or egress patterns favor it; keep S3 API calls behind one storage module.

## Background jobs, reminders, and notifications

The MVP has **no server-side scheduler**. Review due dates are computed locally from saved/completed timestamps; opening the app recalculates projections. This avoids auth-coupled cron work and keeps the app usable offline.

At M2/M3, when reminders or media processing arrive:

- Use the Postgres database as the job queue. In TypeScript, `pg-boss` or `graphile-worker` is sufficient; if a Go worker is introduced, River offers transactional, Postgres-backed jobs with retries and unique jobs. No Redis unless volume and throughput clearly demand it.
- Start with a single small worker service (or Railway cron services that exit after short tasks) in the same project and region. Keep jobs idempotent with unique keys and bounded retries.
- Web Push: add VAPID keys, a push subscription endpoint, and a service worker `push` handler. On iOS, Web Push requires the PWA to be added to the Home Screen and permission granted from a user gesture. Reminders should be opt-in and only used when sync lets the server know what is due; otherwise prefer in-app due counts.
- Other later jobs: weekly/monthly report snapshots, media transcription/normalization, cleanup of expired recordings and usage rows, and conversation compaction. Run AI tasks inline when the user is waiting; queue only long or scheduled work.

## Future voice and media

Voice is important to the product but explicitly after the text foundation. Design the seam now, implement at M2 after a prototype validates controls and feedback timing.

Recommended first voice shape:

- **Live conversation:** provider realtime speech-to-speech over **WebRTC** in the browser. The browser asks Nitro for a short-lived session; Nitro authenticates the owner, applies rate/minute caps, and mints an ephemeral client secret with the provider using the server-held key. The long-lived provider key never reaches the browser. Audio then flows browser ↔ provider directly for low latency; the server stays out of the media path.
- **Fallback pipeline:** record short clips with MediaRecorder/Web Audio, send to an STT endpoint, generate tutor reply via `packages/ai`, and stream TTS audio back. This is easier to budget and evaluate but has more latency than realtime WebRTC.
- **If self-hosted speech or heavy media processing is required:** add the optional Go worker (`services/worker`) for ffmpeg, whisper.cpp, audio segmentation, and retries, reading jobs from Postgres and writing media to the private bucket. It remains a private service; Nitro mints client access and owns auth.
- **Storage and privacy:** transcripts may be stored locally as conversation events; raw recordings are off by default, require explicit consent, live in the private bucket with retention, and are deletable. Do not send recordings to integrations without per-share consent.
- **Assessment:** voice produces separate listening/speaking evidence; it must not retroactively change text review scores or establish "thinking in English" from a single conversation. Pronunciation/fluency metrics need their own rubric and evidence display.
- **Cost controls:** realtime audio is metered per minute/token and can dwarf all infrastructure costs. Set a hard monthly minute cap, show remaining minutes, default to push-to-talk or short sessions, and make BYOK available for heavy use. Use the provider region closest to Singapore/user to control latency.
- **PWA caveats:** microphone permission requires HTTPS and a user gesture; iOS PWA audio session behavior needs real-device testing; background audio is unreliable in installed web apps. Do not promise native-app-grade background listening.

Reference: [OpenAI Realtime WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc) (server mints ephemeral client secrets; WebRTC recommended for browser clients).

## Deployment and operations

### Railway project layout

| Milestone | Services in one Railway project (Singapore) | Notes |
| --- | --- | --- |
| MVP | `web` (Nuxt/Nitro Node container) | Always-on Hobby; custom domain; health check `/api/health`; no database or bucket |
| M2 voice/media | `web` + private `bucket` + optional `worker` | Worker has no public domain; private network only; recordings opt-in |
| M3 sync/workspace | `web` + `postgres` + `bucket` + `worker`/cron | Same region as Postgres; migrate on deploy with single replica |
| M4 public | Same services, possibly multiple `web` replicas and Pro plan | Pro for scheduled backups/PITR, longer logs, higher limits |

MVP deployment details:

- Build with `nuxt build`; start with `node .output/server/index.mjs`; listen on `$PORT` and `::` per Railway guidance. Use Node 22 LTS or newer to satisfy Nuxt and Mastra runtime requirements.
- Set only server-side secrets: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, OAuth client id/secret, `ALLOWED_EMAIL`, `AI_PROVIDER_API_KEY`, and task limits/timeouts. Never expose a secret through `NUXT_PUBLIC_*` or client bundles.
- Use a custom domain on Hobby (up to two) so the PWA origin, cookies, and installed app identity stay stable. Railway-provided HTTPS is fine for development.
- Deploy from GitHub on merge to main. Keep one production environment; add staging only when database migrations begin.
- Set a Railway workspace usage alert and hard limit. Set a provider-side monthly spend cap at the same time.

When M3 adds Postgres, run Drizzle migrations as an idempotent pre-start step or a one-off release command while there is one web replica; never let multiple replicas race migrations. Use Railway private DNS (`*.railway.internal`) for service-to-service traffic. Keep services in the same region to avoid cross-region latency and egress.

### Backups and recovery

- **MVP:** versioned local JSON export is the only backup. Onboarding should install the PWA to the Home Screen and call `navigator.storage.persist()`. Test export → clear site data → import before relying on it.
- **M3 on Hobby:** scheduled/manual volume backups and point-in-time recovery require Pro on Railway. Until then, run a small cron service that executes `pg_dump` and uploads the compressed dump to a Railway Bucket, and download a copy occasionally. Do a restore drill into a throwaway database.
- **At public launch:** move to Pro and enable scheduled volume backups plus PITR, and keep a periodic logical dump offsite. Back up `BETTER_AUTH_SECRET` and OAuth credentials in a password manager; losing the secret invalidates sessions.

### Observability

- Structured JSON logs with `requestId`, route, task, provider, model, status, latency, input/output tokens, and estimated cost. **No prompt or response text, no article content, no API keys.**
- `/api/health` verifies the process and (at M3) database connectivity without calling AI providers.
- Track AI task latency, error rate, leak-rejection rate, inconclusive rate, and token spend locally and later in the usage ledger. Weekly review of the first 20 judgments is a product check, not production telemetry.
- Use Railway metrics and log alerts; add a lightweight error tracker (for example Sentry with scrubbed payloads) only if debugging requires it. Mastra Studio/evals can run locally or in development without being exposed in production.

## Costs

All infrastructure numbers below come from Railway's live pricing page and documentation checked **2026-12-24**. AI prices change frequently; use the formulas with current provider rates rather than baking model prices into code.

### Infrastructure

| Item | Price / allowance | MVP expectation | Notes |
| --- | --- | --- | --- |
| Railway Hobby | $5/month including $5 usage credits | $5/month | Always-on; Free plan sleeps in 5–10 minutes and is unsuitable for SSE/voice |
| Web service usage | Memory ~$10/GB-month, CPU ~$20/vCPU-month | Within included credit for a low-traffic personal app | Railway's Dec 2026 measurements: Express+Postgres $2.12, Next.js+Postgres $3.13 usage/month |
| Railway Postgres (M3) | Draws from same usage credit; volume $0.15/GB-month | Likely still near $5 total | Same project/region; small personal data volume |
| Domain (optional) | ~$10–20/year | ~$1–2/month equivalent | Stable PWA origin recommended |
| Railway Bucket (M2/M3) | $0.015/GB-month, free bucket egress | $0 for text MVP; media only | 1 GB ≈ $0.015; 100 GB ≈ $1.50; service uploads also incur $0.05/GB egress |
| Railway Pro (M4) | $20/month including $20 usage | Not needed for MVP | Needed for scheduled backups/PITR, 30-day logs, more replicas |
| Background worker (M2/M3+) | Standard container usage | Small; only when jobs exist | Avoid running a second always-on process for nothing |
| Error tracking/email (later) | Free/low tiers likely | $0–10/month | Only when push/magic links/error tracking exist |

### AI text usage

Use this model:

`monthly AI cost = (input tokens × input price + output tokens × output price) / 1,000,000`

Illustrative personal usage, not a quote:

- **Light use:** ~5 tutor/explain/judge interactions per day, about 12k input and 1.8k output tokens/day → ~360k input and ~54k output tokens/month. At an illustrative blended rate of $1/1M input and $5/1M output, that is ~$0.63/month. At premium rates of $3/1M input and $15/1M output, ~$1.89/month.
- **Heavy text use:** ~30 tutor turns/day, about 45k input and 6k output tokens/day → ~1.35M input and ~180k output tokens/month. At $1/$5 per 1M that is ~$2.25/month; at $3/$15, ~$6.75/month.

For a single learner, managed text AI is likely single-digit dollars per month with a mid-tier model. Set a hard provider cap (for example $15–20/month) and alert thresholds. If usage approaches the cap, degrade gracefully: smaller model for explanations/scenario drafts, shorter context, or BYOK—never fail an in-progress review without preserving drafts.

### Voice and media (later)

Realtime audio is priced per audio minute or audio token and is the largest cost risk. Budget by minutes, not requests:

`monthly voice cost ≈ daily minutes × 30 × provider rate per minute`

For example, 15 minutes/day at a hypothetical $0.10/minute is ~$45/month; at $0.30/minute it is ~$135/month. Treat those as sizing examples only and verify current provider rates before building. Require a hard monthly voice-minute cap, show remaining minutes, default to short push-to-talk sessions, and allow BYOK for heavy use. Media storage is cheap at personal scale (Railway Bucket $0.015/GB-month); transcription compute and model usage dominate.

### Public stage

Add Pro ($20/month baseline), optional email provider, more storage, and possibly a paid AI allowance or BYOK-only mode. Per-user rate limits, quotas, and abuse controls become mandatory once accounts are open. Keep game scores separate from paid/proficiency data.

## Repository layout

Design-only proposed layout; no code is created by this document. Use pnpm workspaces; add Turborepo only if build orchestration becomes slow.

```text
lingora/
├─ ARCHITECTURE.md                  # this document
├─ package.json
├─ pnpm-workspace.yaml
├─ apps/
│  └─ web/                          # Nuxt 4 PWA + Nitro server
│     ├─ app/
│     │  ├─ pages/                  # Home, Library, Reader, Review, Feedback, Insights
│     │  ├─ components/             # shell, reader, tutor pane, review composer, sheets
│     │  ├─ composables/            # IndexedDB access, AI client, PWA install/update
│     │  └─ stores/                 # UI/projection state only
│     ├─ server/
│     │  ├─ api/
│     │  │  ├─ auth/[...all].ts     # Better Auth handler
│     │  │  ├─ ai/                  # explain, scenario, tutor (SSE), judge
│     │  │  ├─ voice/session.post.ts# [M2] ephemeral realtime token
│     │  │  └─ sync/                # [M3] push/pull
│     │  ├─ utils/                  # requireOwner, AI gateway, rate limits
│     │  └─ routes/                 # health, etc.
│     ├─ public/                    # PWA icons, static assets
│     ├─ nuxt.config.ts
│     └─ tests/                     # Playwright PWA + flow tests
├─ packages/
│  ├─ core/                         # pure domain: schemas, policy, scheduler, XP, ids, time
│  │  └─ tests/                     # Vitest: boundaries, failures, clock, policy versions
│  ├─ ai/                           # Mastra agents/tasks, prompts, Zod outputs, routing config
│  └─ db/                           # [M3] Drizzle schema, migrations, sync repositories
├─ services/
│  └─ worker/                       # [M2/M3+] optional TS worker; Go only if justified
├─ docs/
│  └─ adr/                          # accepted ADR files derived from proposals below
└─ .agents/                         # future orb setup/resume scripts when implementation starts
```

Rules for contributors:

- `packages/core` imports no Vue, Nitro, Dexie, Node, or network code. It is the single place for scheduling and schema validation and is tested first.
- `packages/ai` is server-only. Prompts and model names live in versioned files; each task export has input/output schemas and a fake provider for tests.
- `apps/web` owns IndexedDB and UI. It calls task endpoints; it never contains provider SDK calls or secrets.
- `packages/db` and `services/worker` own server persistence and jobs only after M3/M2 triggers. They import `packages/core` for schemas, not UI.
- Tests that guard the release: scheduler state transitions and clock boundaries; attempt/XP idempotency under retry; scenario leak rejection; streaming abort/failure; PWA close/reopen with local state; Better Auth owner gate rejection; export/import round trip. Playwright covers the install/reopen and offline flows; Vitest covers core and AI schema contracts.

## Trade-offs

| Decision | Benefit | Cost / risk | Revisit trigger |
| --- | --- | --- | --- |
| Single Nuxt/Nitro deployable over Nuxt + Go + Mastra server | One deploy, one auth boundary, lowest solo ops | Tight coupling inside one process; Node handles streaming | Measured concurrency limits, long media/transcription jobs, or team growth → extract worker/Go |
| Local-first device state over server-first | Offline, privacy, fast, no DB in MVP | Device loss risk; sync later must merge state | Multi-device demand or zero-loss backup requirement → move sync earlier |
| Stateless Better Auth gate over DB sessions | No database or email setup in MVP; built-in OAuth/cookies | No server revocation; OAuth misconfig could lock out owner | Sync arrives or more than one user → DB sessions + passkeys |
| Mastra as library over Mastra server | Keeps routing/auth in Nitro; uses agents/structured output | Framework coupling and bundle size; API churn | Multi-step server workflows/evals need Mastra storage → enable `@mastra/pg` separately |
| POST SSE over WebSocket for text | Simple, proxy-friendly, works with fetch/AbortController | One-way; reconnect is manual | Live voice or bidirectional collaboration → WebRTC/WebSocket at M2 |
| Event-log sync + LWW vs CRDT | Simple to reason about; immutable attempts never conflict | Concurrent text edits need conflict copies | Frequent multi-device editing of same notes → richer merge/CRDT |
| Postgres queue over Redis/BullMQ | One fewer service; transactional enqueue | Lower throughput ceiling; fine for personal scale | High job volume/throughput → dedicated queue |
| Provider WebRTC voice over server relay | Low latency, server off media path | Provider lock-in; need ephemeral token endpoint; data goes direct to provider | Self-hosted speech or provider limits → Go media gateway |
| Railway over Neon/Cloudflare/Fly | One project, private network, simple billing | Hobby backup constraints; less edge control | Need branching/global edge → Neon/Cloudflare hybrid |
| Managed key in MVP over BYOK-first | Zero setup for Bobby; provider cap protects spend | Single provider dependency; cost sits with owner | Multi-provider/BYOK demand → encrypted vault/pass-through and task routing |

## MVP needs vs later options

### M1 — Personal web app and PWA (must ship the release test)

- Nuxt app shell + installable PWA (`display: standalone`, shell caching, offline reading/history, install prompt).
- IndexedDB schema, pure `packages/core` policy, local clock, JSON export/import.
- Paste text/Markdown source, preserve reading position, select expression, structured explanation with simpler example and Chinese help on demand, save phrase with sentence/source/meaning.
- Tutor chat (streamed) with natural recast, inspect/dismiss correction, retry preserving draft.
- Scenario generation with leak checks and private sample answer; review screen hiding source/prior notes; draft autosave, freeze, hint, skip, provider-failure state, attempts/decisions/XP projections.
- Structured `judgeReview` with conservative outcome enum; deterministic interval mapping; basic Insights with independent/assisted/clear-miss/inconclusive/skip/failure counts and "insufficient evidence" when denominator is zero; basic XP once per completed review.
- Better Auth stateless single-owner OAuth gate for AI routes; same-origin Nitro gateway; one managed provider key with hard cap; request limits, timeouts, SSE abort.
- Railway Hobby in Singapore, custom domain optional, health check, scrubbed logs, usage alert/hard limit.

**Explicitly not in M1:** server database, cloud sync/backups, object storage, push notifications, voice/audio, media imports, browser extension, Anki/Obsidian/Notion, public leaderboards/multi-user, MCP/integrations, local models, BYOK vault, Mastra server/memory storage, Go service.

### M2 — Listening and speaking

- Provider realtime WebRTC voice with ephemeral client secret from Nitro; cost/minute caps; push-to-talk option.
- STT → tutor → TTS fallback evaluated against realtime; transcript stored locally; raw recording opt-in.
- Private Railway Bucket for audio/media; retention and delete controls; optional worker (TS first; Go for media/ffmpeg/self-hosted STT if justified).
- Separate speaking/listening evidence views; no mixing with text review scores.

### M3 — Connected workspace

- Railway Postgres + Drizzle; Better Auth DB sessions, passkeys/magic link, optional devices list; usage ledger.
- Append-only sync protocol with cursors, conflict copies, tombstones, export/delete; sync UI and last-synced/error states.
- Web Push (installed PWA only) with VAPID; Postgres-backed queue/worker; optional cron for dumps.
- Broader imports (URLs, PDFs, EPUBs, audio/video where permitted), folders/tags/collections, search, knowledge links/encounters, reports, conversation history, game mechanics beyond basic XP.
- Integration/export adapters (Anki, Obsidian, Notion) with explicit per-item sharing consent.

### M4 — Public readiness

- Multi-user isolation, organization/workspace roles if needed, quotas and abuse controls, deletion/export, moderation policy.
- Pro Railway plan with scheduled backups/PITR and restore drills; cost controls; provider routing with fallbacks and BYOK vault.
- Opt-in rankings/leaderboards, MCP connections with permission scopes, browser capture extension, local model option, production evals.

## Risks and mitigations

| Risk | Impact | Mitigation | Verification |
| --- | --- | --- | --- |
| Model misjudges valid paraphrase or unclear use | Wrong schedule and eroded trust | Conservative outcome schema, local policy caps assistance, default inconclusive on uncertainty, manual review of first 20, append-only overrides | Golden-set evals; manual review log; inspect decision reasons |
| Scenario leaks target or near-synonym | Invalid review evidence | Deterministic target/lemma leak checks, private sample answer, replacement once, neutral fallback; mark leaked prompt invalid | Leak tests in `packages/core`; sample first scenarios manually |
| iOS/PWA storage evicted or user clears data | Lost learning history | Install-first onboarding, `display: standalone`, `storage.persist()`, JSON export, optional M3 sync/backups | Export/import round trip; reinstall test on real iPhone |
| Stateless auth lockout or wrong owner allowed | Blocked AI or exposed spend | Restrict OAuth app, server-side allowlist on every request, test rejection, fallback to DB sessions at M3 | Auth integration test with allowed and non-allowed accounts |
| SSE buffered or cut by proxy/timeouts | Tutor appears broken | Correct SSE headers, compression off, heartbeats, server timeout, AbortSignal; test via Railway domain | End-to-end streaming test on deployed URL |
| AI or voice cost spike | Bill shock or abuse | Provider hard cap, request size/token/time limits, concurrency limits, voice minute cap, usage alerts, BYOK option | Provider dashboard cap + monthly ledger review |
| Mastra/Nuxt bundling or API drift | Build failures or slow upgrades | Confine imports to `packages/ai`; thin task interface; externalize server deps; pin versions | CI build + contract tests with fake provider |
| Sync conflicts or duplicate XP | Corrupted progress | Append-only events, unique `(attempt_id)` XP, conflict copies, tombstones, export | Multi-device offline conflict tests before enabling sync |
| Prompt injection from pasted text or tools | Data exfiltration or unwanted actions | No tools in MVP; treat source as data; strict CSP; later tools require explicit approvals/allowlists | Security review before any integration/MCP launch |
| Scope creep into voice/media/sync early | MVP never validates the return loop | Milestone gates, release test, explicit not-in-M1 list | Review against M1 release test before adding scope |

## Proposed ADRs

All are **Proposed** and should move to accepted ADR files under `docs/adr/` only when implementation is authorized.

### ADR-001: Device owns learning state in the MVP

**Decision:** IndexedDB is the runtime system of record for sources, expressions, conversations, attempts, judgments, decisions, XP, and settings. The server is stateless for learner data in M1. Every derived schedule is a projection recomputed from versioned policy and immutable events; JSON export/import is mandatory.  
**Why:** Matches the approved local-first PRD, enables offline reading/review, avoids a database and privacy risk in M1, and keeps the single-user loop fast.  
**Revisit:** If multi-device continuity or zero-loss backup becomes a launch requirement, pull M3 sync/backup forward.

### ADR-002: One Nuxt/Nitro deployable; defer Go

**Decision:** Ship the PWA, auth handler, and AI gateway as one Nuxt 4 + Nitro Node service on Railway. Do not add a Go service in M1. Add a private worker later only for queued/media/voice work, using Go only if a concrete workload justifies it.  
**Why:** One deployable minimizes ops, auth duplication, and networking for a solo personal app. No M1 workload needs Go's strengths.  
**Revisit:** Long audio/video processing, self-hosted speech models, measured streaming concurrency limits, or a need for strict language isolation.

### ADR-003: Mastra is a server-only library, not a server or memory store

**Decision:** Use Mastra agents/tasks, structured output, and model routing inside `packages/ai`, imported by Nitro routes. Do not run the Mastra server, do not enable Mastra memory, and do not use Mastra Postgres storage in M1.  
**Why:** Nitro already owns auth, routing, cookies, and SSE; learner history and memory belong on the device. A second server or memory store adds weight and splits truth.  
**Revisit:** Multi-step server workflows, durable evals, or server-side reports need Mastra workflows/storage; isolate those tables from learner data.

### ADR-004: Better Auth stateless owner gate in M1, database sessions at M3

**Decision:** Mount Better Auth inside Nitro. In M1 use stateless encrypted cookie sessions with one OAuth provider and a server-enforced `ALLOWED_EMAIL` allowlist on every protected route. At M3 switch to Postgres sessions, add passkeys/magic link, and enable DB-backed rate limits.  
**Why:** Avoids a database and custom auth in M1 while using a maintained library that scales to real accounts. Local screens stay usable without login; only remote AI requires the owner gate.  
**Revisit:** If stateless revocation or multi-user support is needed before sync; if OAuth lockout risk feels unacceptable, bring Postgres forward.

### ADR-005: Deterministic versioned review policy in `packages/core`

**Decision:** Model provides schema-validated outcome evidence only; local rules map outcome + recorded hint/leak flags to gap changes, due dates, and XP. Store `policyVersion` with every decision; corrections append events and recompute projections. Configure gaps `[1, 3, 7, 14, 30]` days, reset to 1 day after assistance/misuse, unchanged on skip/failure, preserve gap on inconclusive.  
**Why:** Makes scheduling inspectable, testable, and independent of model drift; matches the research rule that teaching and measurement stay separate.  
**Revisit:** After the personal pilot and manual inspection of first 20 judgments; inconclusive retry interval (1 vs 2 days) must be confirmed.

### ADR-006: POST SSE for tutor text; validated JSON for structured tasks

**Decision:** Stream only conversational tutor replies over same-origin `POST` SSE with `ReadableStream`, abort propagation, and explicit `delta`/`correction`/`usage`/`done`/`error` events. Explanations, scenarios, and review judgments use non-streaming JSON validated by Zod before persistence.  
**Why:** Progressive text improves chat UX; partial structured JSON is a correctness hazard. SSE is simpler than WebSockets and works over standard HTTP.  
**Revisit:** Live voice or bidirectional collaboration needs WebRTC/WebSocket (M2).

### ADR-007: Railway Hobby in Singapore with one project per environment

**Decision:** Host `web` on Railway Hobby in `asia-southeast1` (Singapore), with a custom domain when available, alert and hard spend limit, and no database in M1. Add Postgres/Bucket/worker in the same project and region at their milestones; upgrade to Pro for scheduled backups/PITR at public launch.  
**Why:** Always-on service fits SSE and voice; small-app cost fits in the $5 credit; Singapore minimizes latency for the user. Free plan sleeping breaks interactive streaming.  
**Revisit:** If backup requirements force Pro earlier, or traffic/media requires more regions or replicas.

### ADR-008: M3 sync uses an append-only event log with LWW documents

**Decision:** Sync client outbox events to `sync_events` in Postgres using client-generated IDs and idempotent push/pull cursors. Immutable attempts/decisions/XP merge by ID with unique XP per attempt; mutable text/settings use last-writer-wins with a visible conflict copy rather than silent loss; deletes use tombstones.  
**Why:** Personal-scale sync does not need CRDT complexity; event sourcing matches local history and makes conflicts inspectable.  
**Revisit:** Frequent concurrent editing of the same documents on multiple devices, or collaborative workspaces.

### ADR-009: No object storage until media; then private Railway Buckets

**Decision:** Keep text and metadata in IndexedDB/Postgres. When media/recordings arrive, store blobs privately in Railway Buckets with `u/{userId}/{kind}/{sha256}` keys, short-lived presigned URLs, per-object retention, and explicit consent for recordings; keep storage behind an S3-compatible module.  
**Why:** Avoids unused infrastructure and public leakage; buckets cost $0.015/GB-month with free egress at this scale.  
**Revisit:** Cross-vendor backup or egress needs → Cloudflare R2 behind the same interface.

### ADR-010: Background jobs start at M2/M3 on Postgres; Go worker optional

**Decision:** No server scheduler in M1. At M2/M3 use a Postgres-backed job queue (`pg-boss`/`graphile-worker` in TS, or River in Go) with one small worker/cron service. Add Redis only if throughput requires it.  
**Why:** One fewer service; transactional jobs fit existing Postgres; reminders and media are low volume.  
**Revisit:** High-throughput media or voice processing, or many users.

### ADR-011: Voice uses provider-direct WebRTC with ephemeral tokens

**Decision:** At M2 prototype realtime voice via provider WebRTC. Nitro authenticates the owner, enforces minute caps, and mints a short-lived client secret; long-lived keys stay on the server. Raw recordings are off by default and, if enabled, stored in the private bucket with retention. Voice evidence stays separate from text scores.  
**Why:** Lowest latency without relaying media through the server; matches provider guidance; avoids exposing long-lived keys.  
**Revisit:** Provider limits/pricing, need for self-hosted speech, or background audio requirements → evaluate STT/TTS pipeline and Go media worker.

### ADR-012: Server-held managed AI key with task limits in M1; routing and BYOK later

**Decision:** M1 uses one managed provider key in Railway variables, hard provider-side budget cap, server request size/token/time limits, and no prompt logging. Later add a server task-routing table, allowlisted OpenAI-compatible gateways, encrypted BYOK vault or in-memory pass-through, and local models with explicit local↔remote consent.  
**Why:** Zero setup and predictable spend for one learner; avoids putting keys in XSS-prone browser storage; keeps provider choices open behind `packages/ai` tasks.  
**Revisit:** Multi-provider reliability, BYOK demand, or cost caps being hit.

## Open decisions

| # | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | Start optional cloud backup/sync in M1 or wait for M3? | Ship install-first onboarding + `storage.persist()` + JSON export in M1; keep sync at M3 unless losing device data is unacceptable | Local-first is simpler, but PWA storage can still be cleared or evicted; this is the main data-loss trade-off |
| 2 | Inconclusive retry interval: 1 day (research) or 2 days (prototype)? | Confirm before coding `policy.v1`; keep it a config value either way | Affects due wording, tests, and pilot interpretation; sources currently differ |
| 3 | Which OAuth provider and owner email for the M1 gate? | One Google or GitHub account controlled by Bobby, allowlisted by email | Needed for stateless Better Auth setup and lockout recovery |
| 4 | Which managed AI provider/model and what monthly hard cap? | One mid-tier text model; cap around $15–20/month initially | Sets quality, latency, and spend ceiling; easy to change behind task routing |
| 5 | Accept deferring Go until media/voice or measured need? | Yes — no Go in M1 | Keeps deployment to one service; revisits cleanly at M2/M3 |
| 6 | Should M3 sync store plaintext for server search/reports or use client-side encrypted backup? | Start with minimal server-readable sync and explicit consent; consider E2EE for backup-only mode later | Encryption improves privacy but complicates search, reports, and multi-device key recovery |
| 7 | Voice prototype shape and minute budget at M2? | Test provider WebRTC and short PTT sessions after M1; set a hard monthly minute cap | Realtime audio could exceed all infra costs; controls need real-device testing on iOS |
| 8 | Railway plan/domain and spend limit? | Hobby ($5) + custom domain now, workspace hard limit set; Pro at public launch | Prevents bill surprises and gives stable PWA origin; Pro adds backup/PITR features |

## References

- Product: [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4), [Research container](https://app.notion.com/p/4401bd17ad888156956cd634cb3e352d), [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b), [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf)
- Design: [Accepted prototype v2](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1), [IA and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1)
- Nuxt: [server engine and streaming](https://nuxt.com/docs/4.x/guide/concepts/server-engine), [Docker/Node deployment](https://nuxt.com/deploy/docker), [@vite-pwa/nuxt](https://github.com/vite-pwa/nuxt), [Nuxt PWA guide](https://www.pwa.live/learn/nuxt-pwa)
- Mastra: [deployment](https://mastra.ai/docs/deployment/overview), [server adapters](https://mastra.ai/docs/server/server-adapters), [memory](https://mastra.ai/docs/memory/overview), [storage](https://mastra.ai/docs/storage/overview), [model providers](https://mastra.ai/docs/getting-started/model-providers), [structured output](https://mastra.ai/docs/agents/structured-output)
- Better Auth: [Nuxt integration](https://better-auth.com/docs/integrations/nuxt), [session management](https://better-auth.com/docs/concepts/session-management), [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql), [rate limit](https://better-auth.com/docs/concepts/rate-limit), [organization plugin](https://better-auth.com/docs/plugins/organization)
- Railway: [pricing](https://railway.com/pricing), [regions](https://docs.railway.com/deployments/regions), [Postgres backups](https://docs.railway.com/guides/postgres-backups-restores), [storage buckets](https://railway.com/features/storage-buckets), [cron jobs](https://docs.railway.com/guides/cron-jobs), [private networking](https://docs.railway.com/networking/private-networking), [app sleeping](https://docs.railway.com/reference/app-sleeping)
- Storage: [MDN quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [PWA storage on iOS](http://progressivewebapps.com/platforms/ios-safari)
- Jobs and voice: [River](https://riverqueue.com/), [OpenAI Realtime WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc)


