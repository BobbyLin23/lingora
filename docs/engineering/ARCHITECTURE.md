# Lingora Technical Architecture

**Status:** Milestone 1 architecture **approved** 24 December 2026; documentation and design only. No application implementation is included in this repository. The engineering defaults in [Engineering defaults](#engineering-defaults-recommended-not-approved) are recommendations, not approved decisions.

**Date:** 24 December 2026 (approved update; original proposal also dated 24 December 2026)

**Scope:** personal-first, text-first PWA; automatic encrypted cloud backup in Milestone 1; full sync later; future voice and public readiness.

**Source:** [Lingora Technical Architecture](https://app.notion.com/p/4401bd17ad888124b4ffec0a102eb335) (Notion page, synced in place)

**Superseded proposal:** [Lingora Technical Architecture — 24 December 2026 proposal archive](ARCHITECTURE-2026-12-24-proposal.md) preserves the full earlier proposal, tables, and citations for history.

Sources used:
- [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) (approved)
- [Research: Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b) and [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf), linked from [Research](https://app.notion.com/p/4401bd17ad888156956cd634cb3e352d)
- [Accepted prototype v2](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1)
- [Information architecture and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1)
- [Design system v1.0](https://app.notion.com/p/4401bd17ad888196bb9acf94f4c785dc)
- [Learning engine and AI tutor specification](../engineering/LEARNING_ENGINE.md)
- Accepted Milestone 1 decisions in [ADRs 0001–0012](../adr/README.md)
- Public documentation and pricing checked 2026-12-24; links appear in the relevant sections. Budget, pricing, recovery, and retention details that were not decided remain open.

> **Review outcome (24 December 2026).** The Milestone 1 architecture is approved. It replaces the earlier proposed device-only, stateless-auth, no-database topology. Local learning data remains owned by the device in Dexie.js/IndexedDB. Milestone 1 adds a modular Nuxt 4/Nitro monolith in a Turborepo + pnpm workspace, Reka UI + Tailwind CSS v4 with no purple, Mastra server-side in process, a configurable OpenAI-compatible API with server-side secrets, Better Auth with GitHub and Google OAuth behind a personal allowlist, Neon PostgreSQL from Milestone 1 with Drizzle ORM and Drizzle Kit for accounts/sessions, backup metadata and usage, automatic encrypted versioned snapshots in private Cloudflare R2 plus manual JSON export/restore, Railway app hosting, and Cloudflare DNS. Go is deferred and full cloud sync remains later.

## Approved Milestone 1 architecture

**Build Milestone 1 as one modular Nuxt 4/Nitro monolith deployed on Railway, with learning data owned by the device, Neon PostgreSQL for account and backup metadata, and private Cloudflare R2 for automatic encrypted backup snapshots.** Full multi-device sync is deferred; Go is deferred.

- **Application and workspace:** Nuxt 4 + Vue 3 + TypeScript with Nitro server routes in one modular monolith; Turborepo + pnpm workspace; Reka UI + Tailwind CSS v4 with the design system's no-purple guardrail. See [ADR-0001](../adr/0001-modular-monolith.md), [ADR-0002](../adr/0002-turborepo-and-pnpm.md), [ADR-0003](../adr/0003-nuxt-and-nitro.md), and [ADR-0004](../adr/0004-reka-ui-and-tailwind.md).
- **Device state:** Dexie.js/IndexedDB owns local learning data: sources, expressions, conversations, drafts, scenarios, attempts, judgments, decisions, review projections, XP, and settings. A pure TypeScript core owns the deterministic review policy and clock. See [ADR-0009](../adr/0009-local-first-storage.md).
- **Auth:** Better Auth runs inside Nitro with GitHub and Google OAuth, database-backed sessions in Neon PostgreSQL, and a server-enforced personal allowlist. Local screens remain usable offline; remote AI and backup operations require the owner session. See [ADR-0007](../adr/0007-better-auth-and-oauth.md).
- **AI:** Mastra runs server-side in process as the orchestration library inside `packages/ai`. It organizes tasks, agents, prompts, structured outputs, OpenAI-compatible provider configuration, and later evals. Mastra memory and storage are not the learner's record. The provider endpoint is a configurable OpenAI-compatible API configured server-side; secrets never reach the browser. Exact provider, base URL, model, and budgets remain open. See [ADR-0005](../adr/0005-mastra-ai-orchestration.md) and [ADR-0006](../adr/0006-openai-compatible-providers.md).
- **Server data:** Neon PostgreSQL is present from Milestone 1 through Drizzle ORM and Drizzle Kit for accounts/sessions, backup metadata, and usage. It is not the learning system of record and does not store prompts, responses, sources, or attempts. See [ADR-0008](../adr/0008-neon-and-drizzle.md).
- **Backup and restore:** Automatic encrypted versioned snapshots go to private Cloudflare R2, alongside manual JSON export/restore. Full sync is later. Encryption key management, recovery flow, retention, and versioning cadence remain open. See [ADR-0010](../adr/0010-automatic-cloud-backup.md) and [ADR-0011](../adr/0011-cloudflare-r2.md).
- **Streaming:** Tutor prose streams over same-origin `POST` + Server-Sent Events backed by a `ReadableStream`. Explanations, scenarios, and review judgments use validated JSON; the review verdict is never treated as valid until schema validation completes.
- **Hosting and DNS:** Railway hosts the application service; Cloudflare DNS manages DNS. Railway plan, region, custom domain, and spend limit details remain open; the earlier proposal recommended Hobby in Singapore (`asia-southeast1`) as a starting baseline. See [ADR-0012](../adr/0012-railway-deployment.md).
- **Deferred:** Go service, Redis, background worker, standalone Mastra server, full cloud sync, live voice, media imports, integrations, multi-user workspaces, BYOK, local models, and social features. Add a worker only when measured jobs require one, writing TypeScript first; introduce Go only for a concrete media/voice workload.

### Decisions at a glance

| Question | Approved Milestone 1 decision | Later option / open item |
| --- | --- | --- |
| Service boundaries | One modular Nuxt/Nitro monolith; defer Go | Extract private worker only on measured need; Go only for concrete media/voice workload ([ADR-0001](../adr/0001-modular-monolith.md)) |
| Workspace tooling | Turborepo + pnpm | Additional packages/CI caching as needed; package scope `@lingora/*` is only a recommended default ([ADR-0002](../adr/0002-turborepo-and-pnpm.md)) |
| Application stack | Nuxt 4 + Vue 3 + TypeScript + Nitro | Voice/media seams later ([ADR-0003](../adr/0003-nuxt-and-nitro.md)) |
| UI implementation | Reka UI + Tailwind CSS v4; no purple | Confirm component wrappers and token setup; Lucide Vue/VueUse/Pinia are recommended defaults ([ADR-0004](../adr/0004-reka-ui-and-tailwind.md)) |
| AI orchestration | Mastra server-side in process | Mastra workflows/evals later only if server-side jobs need them ([ADR-0005](../adr/0005-mastra-ai-orchestration.md)) |
| AI provider | Configurable OpenAI-compatible API; secrets server-side | Exact provider/model, budgets, task routing, fallbacks, BYOK vault/pass-through, local models ([ADR-0006](../adr/0006-openai-compatible-providers.md)) |
| Auth | Better Auth with GitHub + Google OAuth, personal allowlist, DB sessions | Passkeys/magic link, organizations/roles for shared workspaces later ([ADR-0007](../adr/0007-better-auth-and-oauth.md)) |
| Server database | Neon PostgreSQL from M1; Drizzle ORM + Drizzle Kit for accounts/sessions, backup metadata and usage | Server plan/region/backups open; full sync tables later ([ADR-0008](../adr/0008-neon-and-drizzle.md)) |
| Local storage | Dexie.js/IndexedDB owns local learning data; pure TS core; manual JSON export/restore | Full sync later; OPFS for large local media later ([ADR-0009](../adr/0009-local-first-storage.md)) |
| Cloud backup | Automatic encrypted versioned snapshots to private Cloudflare R2; manual JSON export/restore | Encryption/key recovery, retention, cadence, restore semantics, budgets open ([ADR-0010](../adr/0010-automatic-cloud-backup.md)) |
| Object storage | Private Cloudflare R2 from M1 for encrypted snapshots | Later opt-in media/recordings; retention and budget open ([ADR-0011](../adr/0011-cloudflare-r2.md)) |
| Hosting and DNS | Railway app hosting; Cloudflare DNS | Railway plan/region/domain/spend limit and DNS proxy mode open ([ADR-0012](../adr/0012-railway-deployment.md)) |
| Full sync | Deferred; backup is not sync | Event-log sync design remains a future proposal |
| Streaming | Same-origin POST SSE for tutor text; JSON for structured tasks | WebRTC for live voice later at M2 |
| Background jobs | None in M1; deterministic scheduler is local | Postgres-backed queue + small worker later; no Redis initially |
| Cost controls | Usage metadata in Neon; provider/gateway caps and request limits when configured | Exact budgets, quotas, BYOK, voice minute caps remain open |

### Engineering defaults (recommended, not approved)

The following are recommended starting defaults for implementation planning. They are **not approved architecture decisions**, do not create code in this repository, and should be confirmed when implementation starts:

- Package scope `@lingora/*`; strict TypeScript; ESM.
- Lucide Vue icons; VueUse composables; Pinia state; Zod validation; date-fns; unified/remark/rehype content pipeline.
- Nuxt i18n (`@nuxtjs/i18n`).
- Vitest, Vue Test Utils, Playwright; ESLint, Prettier, Lefthook; GitHub Actions, Renovate, Conventional Commits.

## Product constraints the architecture must preserve

The approved PRD and both research reports settle several rules that shape the design more than framework choice does:

1. **The return visit is the product.** Bobby saves an expression from something he read, discusses or retells it, then returns at least 24 hours later to a new situation where the target expression is hidden. He writes before feedback, and the app explains what changes next.
2. **The scheduler is deterministic and inspectable.** Local rules own the clock and interval changes. The model may propose a judgment with a quoted span and reason, but it does not decide dates, XP, or learner-visible outcomes on its own.
3. **Valid alternatives are not errors.** Appropriate independent use extends the gap; help produces an earlier retry; a valid paraphrase leaves target recall inconclusive; skipped items and provider failures leave learning state unchanged. Drafts survive failures.
4. **Local-first is about ownership, not isolation.** Learning history lives on the device by default. Automatic encrypted versioned backup snapshots go to private Cloudflare R2; full cloud sync is later and optional. Turning backup or sync off does not stop remote AI calls. The UI must show which provider receives which excerpt, minimize what is sent, and let Bobby inspect and delete data.
5. **Writing evidence is not speaking evidence.** Text-only results cannot establish spoken fluency. Voice arrives later as a separate track.
6. **Milestone 1 uses one configured text provider and no voice.** Live voice, media imports, full cloud sync, integrations, and social features are explicitly deferred. The stack must leave clean seams for them without building them now.

The prototype and IA add concrete expectations: the installed PWA must reopen to local state and explain why one review is due; drafts and attempts must survive request failure; source and prior notes must stay hidden during recall; the visual app shell must not depend on server-rendered personal data.

### Stated stack preference

Bobby previously selected **Nuxt, Go, Railway, Mastra, and Better Auth**; the PRD treated these as preferred technologies and left topology to the architecture review. The approved Milestone 1 architecture retains Nuxt, Railway, Mastra, and Better Auth, defers Go, and adds Turborepo + pnpm, Reka UI + Tailwind CSS v4, Neon PostgreSQL + Drizzle, and Cloudflare R2 + DNS. Go remains a deliberate later option for media/voice/measured concurrency needs.

## Technology and boundary decisions

Each approved choice below has a full record with context, alternatives, rationale, and consequences in `docs/adr/`.

| Technology / choice | Role in Milestone 1 | Approved or deferred | Record |
| --- | --- | --- | --- |
| Turborepo + pnpm | Workspace and task orchestration | Approved | [ADR-0002](../adr/0002-turborepo-and-pnpm.md) |
| Nuxt 4 + Vue 3 + TypeScript + Nitro | PWA, same-origin API, auth/backup/AI routes, SSE | Approved | [ADR-0003](../adr/0003-nuxt-and-nitro.md) |
| Reka UI + Tailwind CSS v4 | Accessible UI primitives and styling; no purple | Approved | [ADR-0004](../adr/0004-reka-ui-and-tailwind.md) |
| Mastra | Server-side in-process AI orchestration library | Approved | [ADR-0005](../adr/0005-mastra-ai-orchestration.md) |
| OpenAI-compatible API | Configurable provider API with server-side secrets | Approved | [ADR-0006](../adr/0006-openai-compatible-providers.md) |
| Better Auth + GitHub/Google OAuth | Owner authentication with personal allowlist | Approved | [ADR-0007](../adr/0007-better-auth-and-oauth.md) |
| Neon PostgreSQL + Drizzle | Accounts/sessions, backup metadata, usage | Approved | [ADR-0008](../adr/0008-neon-and-drizzle.md) |
| Dexie.js/IndexedDB | Local learning data system of record | Approved | [ADR-0009](../adr/0009-local-first-storage.md) |
| Automatic encrypted backups | Versioned snapshots to private R2 + manual JSON export/restore | Approved | [ADR-0010](../adr/0010-automatic-cloud-backup.md) |
| Cloudflare R2 | Private S3-compatible object storage | Approved | [ADR-0011](../adr/0011-cloudflare-r2.md) |
| Railway + Cloudflare DNS | App hosting and DNS | Approved | [ADR-0012](../adr/0012-railway-deployment.md) |
| Go service | Optional private media/voice worker later | Deferred | [ADR-0001](../adr/0001-modular-monolith.md) |
| Full cloud sync | Multi-device sync | Deferred (later) | Future proposal below |

### Nuxt and Nitro

Nuxt 4 fits because the core screens are a personal SPA backed by same-origin server endpoints. Set the app shell to client rendering (`ssr: false`, or client-only personalized routes) so personal content stays out of server-rendered HTML and service-worker navigation caches. Server routes still exist in the Nitro output and return a `ReadableStream`, enough for SSE without a separate API server. Use `@vite-pwa/nuxt` for the manifest and Workbox service worker if confirmed at implementation; `@nuxtjs/pwa` targets Nuxt 2 and should not be used. Configure the manifest with `display: "standalone"` and cache only the static app shell; never cache `/api/*`, auth responses, AI streams, backup payloads, or article content.

Nuxt couples UI build and API runtime into one process. For a solo personal app that is an advantage: one deploy, one origin, no CORS, one session cookie. Keep framework-specific code at the edges so the domain and AI packages stay plain TypeScript. References: [Nuxt server engine and streaming](https://nuxt.com/docs/4.x/guide/concepts/server-engine), [Nuxt Docker/Node deployment](https://nuxt.com/deploy/docker), [@vite-pwa/nuxt](https://github.com/vite-pwa/nuxt), [PWA storage and SSR caching notes](https://www.pwa.live/learn/nuxt-pwa).

### Go (deferred)

Go fits long-lived binary services, media processing, and high-concurrency network plumbing, but no Milestone 1 workload needs it. Review scheduling is local; AI calls are low-volume single-user requests; metadata persistence is simple CRUD; backup triggers run in the client/Nitro request path. Adding Go now would add a second toolchain, deploy target, auth boundary, and tracing without buying a first-release capability.

Keep Go as a planned option for **M2/M3 media and voice** if needed: audio transcription, ffmpeg normalization, subtitle extraction, self-hosted speech models, or a dedicated realtime gateway. If adopted, make it a private service in the same Railway project using Postgres-backed jobs (River is a good fit on Postgres) and never the public auth boundary. Revisit only when a measured workload exceeds what a TypeScript worker handles.

### Mastra

Mastra provides TypeScript agents, typed structured output, model routing across providers and OpenAI-compatible endpoints, workflows, memory, storage, evals, and observability. It can run as a standalone server or be imported into an existing Node application; its Node requirement is Node.js 22.13 or newer (verify against the chosen Nuxt/Mastra versions).

Use only the **server-side in-process** library in Milestone 1: define tasks and agents in `packages/ai`, validate outputs with Zod, and call them from Nitro routes. Do not deploy Mastra's generated server or Hono adapter; Nitro owns routing, auth, cookies, SSE, and backup endpoints. Do not configure Mastra memory or Mastra storage as learner history in Milestone 1. Mastra memory would create a second server-side copy of learning data that conflicts with local-first ownership, privacy minimization, and deletion.

Keep all Mastra imports confined to `packages/ai` behind small task functions so the framework can be upgraded or replaced without touching Vue or Nitro routes. Add Mastra workflows/evals later for prompt regression checks and multi-step voice/report orchestration only if those jobs actually run server-side. References: [Mastra deployment overview](https://mastra.ai/docs/deployment/overview), [server adapters](https://mastra.ai/docs/server/server-adapters), [memory overview](https://mastra.ai/docs/memory/overview), [storage overview](https://mastra.ai/docs/storage/overview), [model providers](https://mastra.ai/docs/getting-started/model-providers), [structured output](https://mastra.ai/docs/agents/structured-output).

### Better Auth and OAuth

Better Auth is a TypeScript auth library with built-in social providers and plugins for passkeys, magic links, email OTP, organizations, and access control. Its official Nuxt integration mounts `auth.handler` on a catch-all Nitro route and protects routes with `auth.api.getSession`.

Milestone 1 uses database-backed sessions in Neon PostgreSQL through Drizzle, with GitHub and Google OAuth configured. A server-enforced personal allowlist is checked on every protected request and sign-in path; only allowlisted accounts receive access to AI and backup endpoints. The exact allowlisted email addresses, OAuth app ownership, and lockout recovery path remain open deployment decisions. Passkeys, magic links, email OTP, and organizations/roles wait until needed later.

Trade-offs: maintaining OAuth apps and allowlist configuration creates lockout risk, so configure both GitHub and Google and test rejected accounts. Sessions in Postgres support revocation and queryability; keep cookies `HttpOnly`, `Secure`, and `SameSite=Lax`, set trusted origins, enable rate limits, and never expose OAuth secrets client-side. Keep the same `/api/auth/*` route and UI if later adding passkeys or organizations. References: [Better Auth Nuxt integration](https://better-auth.com/docs/integrations/nuxt), [session management](https://better-auth.com/docs/concepts/session-management), [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql), [rate limiting](https://better-auth.com/docs/concepts/rate-limit), [organization plugin](https://better-auth.com/docs/plugins/organization).

### Neon PostgreSQL and Drizzle

Neon PostgreSQL is used from Milestone 1 through Drizzle ORM and Drizzle Kit for accounts/sessions, backup metadata, and usage. Keep server database code in `packages/db`; Drizzle Kit owns schema migrations. Do not store learning content, prompts, or responses there. Neon plan, region, connection pooling, branching strategy, backup retention, and cost limits remain open and should be confirmed before setup. References: [Neon documentation](https://neon.com/docs), [Drizzle ORM](https://orm.drizzle.team/docs/overview), [Drizzle Kit](https://orm.drizzle.team/docs/kit-overview).

### Cloudflare R2 and backup

Cloudflare R2 provides private, S3-compatible object storage for automatic encrypted versioned snapshots in Milestone 1 and later opt-in media. Keep buckets private; Nitro authenticates the owner and stores only object metadata in Neon. Exact bucket layout, encryption key management/recovery, retention, lifecycle, and budget remain open. References: [Cloudflare R2](https://developers.cloudflare.com/r2/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

### Railway and Cloudflare DNS

Railway hosts the Nuxt/Nitro application service. Cloudflare DNS manages DNS for the chosen domain. The earlier proposal recommended Railway Hobby in Singapore (`asia-southeast1`) with one project/environment and a custom domain; plan, region, custom domain, spend limit, and Cloudflare proxy mode remain deployment decisions to confirm. Keep services in one region where possible and test SSE through any proxy. References: [Railway pricing](https://railway.com/pricing), [regions](https://docs.railway.com/deployments/regions), [private networking](https://docs.railway.com/networking/private-networking), [Cloudflare DNS](https://developers.cloudflare.com/dns/).

## Architecture

### System diagram

The solid boxes exist in Milestone 1. Items marked `[later]` or `[M2]` are planned seams, not Milestone 1 work.

```text
┌──────────────────────── Browser / installed PWA (Nuxt 4 + Vue 3 + TypeScript) ─────────────────────────┐
│  App shell: Home · Library/Reader · Tutor · Review · Insights                                            │
│  UI: Reka UI + Tailwind CSS v4 · no purple                                                              │
│  packages/core (pure TS): schemas · review policy · clock · outcome mapping · XP                         │
│                                                                                                          │
│  Dexie.js / IndexedDB (owns local learning data)                 Service worker                          │
│  sources · expressions · conversations · messages                app shell + static assets only           │
│  scenarios · attempts · judgments · decisions                    never /api/* or private content          │
│  reviewItems · xpEvents · settings · drafts                      [device remains runtime record]          │
│  Manual JSON export / restore                                                                            │
└──────────────────────────────────┬───────────────────────────────────────────────────────────────────────┘
                                   │ HTTPS, same origin
                                   │ JSON for structured tasks; POST + SSE for tutor text
                                   │ authenticated backup metadata + encrypted snapshot transfer
                                   ▼
┌──────────────────────── Railway · app hosting · Cloudflare DNS ──────────────────────────────────────────┐
│                                                                                                          │
│  Nuxt 4 / Nitro modular monolith (one Node service)          [M2+] optional worker only when needed     │
│  ├─ /api/auth/*    Better Auth: GitHub + Google OAuth, DB sessions, personal allowlist                   │
│  ├─ /api/ai/*      owner guard → task gateway → Mastra in-process → OpenAI-compatible API                 │
│  ├─ /api/backup/*  owner guard → snapshot metadata + encrypted object transfer                           │
│  └─ /api/health    process + database connectivity                                                        │
│            │                                  │                              │                            │
│            ▼                                  ▼                              ▼                            │
│  ┌─────────────────────────┐      ┌──────────────────────────┐    ┌──────────────────────────────┐      │
│  │ Neon PostgreSQL [M1]    │      │ OpenAI-compatible API    │    │ Cloudflare R2 (private) [M1] │      │
│  │ Drizzle ORM + Kit       │      │ configured server-side   │    │ encrypted versioned backups  │      │
│  │ accounts · sessions     │      │ provider/model/budgets   │    │ later: opt-in media/audio    │      │
│  │ backup metadata · usage │      │ open                     │    │ no public objects            │      │
│  └─────────────────────────┘      └──────────────────────────┘    └──────────────────────────────┘      │
│                                                                                                          │
│  [M2] /api/voice/* provider-direct WebRTC session   [later] /api/sync/* full sync (not M1)               │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Service boundary rules

The primary architectural boundary is **device versus server**: Dexie.js/IndexedDB owns local learning data, while Nitro owns authenticated network operations and server metadata. Everything inside Nitro is a module in one process.

| Module | Runs in | Owns | Must not own |
| --- | --- | --- | --- |
| `apps/web` | Browser + Nitro | UI, PWA shell, routes, auth handler, AI gateway, backup endpoints, request validation | Review scheduling rules; provider, database, or R2 secrets in client code |
| `packages/core` | Browser, Nitro, tests | Zod schemas, IDs, clock abstraction, review policy, gap/decision rules, XP rules, sync event shapes | Network, database, IndexedDB, framework imports |
| `packages/ai` | Nitro only | Mastra agents/tasks, prompt versions, output schemas, OpenAI-compatible routing/configuration, prompt-leak checks | Learner history, scheduling decisions, long-term memory |
| `packages/db` | Nitro (M1) | Drizzle schema, Drizzle Kit migrations, accounts/sessions, backup metadata, usage repositories | Learner content or tutor business logic |
| `services/worker` (later) | Private Railway container | Jobs, push delivery, media/transcription, report generation, retention cleanup | Public ingress or source-of-truth learning data |

This split lets the same `packages/core` code run in the browser to schedule a review and on the server to validate a request or test a policy. Keep it free of I/O and inject `now`/timezone so tests are deterministic.

## Data architecture

### Local learning data in Dexie.js/IndexedDB (approved)

Use Dexie.js on IndexedDB as the runtime system of record for learning data, with a versioned schema and migrations. Dexie.js/IndexedDB owns sources, expressions, conversations, messages, scenarios, attempts, judgments, decisions, review projections, XP, settings, and drafts. Avoid localStorage for anything beyond trivial UI preferences. Keep article text and structured records in IndexedDB for the text MVP. Large binaries (audio, video, PDFs) are deferred; when they arrive, put blobs in OPFS or fetch them from object storage on demand and keep only metadata and small cached excerpts in IndexedDB.

Neon PostgreSQL stores accounts/sessions, backup metadata, and usage; private Cloudflare R2 stores encrypted snapshots. Neither server store is the learning system of record in Milestone 1. Full multi-device sync is deferred; a backup snapshot restores local data and is not a merge protocol.

Request persistent storage with `navigator.storage.persist()` after the app is installed and show storage health subtly in settings. On iOS 17+, WebKit supports the Storage API and grants persistence heuristically, favoring Home Screen web apps. Installed Home Screen apps are exempt from Safari's seven-day script-writable storage cap, but they remain subject to storage-pressure eviction and user clearing; a Safari tab is not exempt. Also note that an installed iOS web app has a separate storage container from Safari and from another copy of the app, so onboarding should ask Bobby to install first and restore or sync must handle an empty second copy gracefully.

Because no browser grants an absolute durability guarantee, Milestone 1 must provide **versioned JSON export/import** (single file containing sources, expressions, attempts, decisions, and settings) and **automatic encrypted versioned snapshots** in private Cloudflare R2. Do not rely on the service worker for data; it caches only the shell and assets. References: [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [PWA storage on iOS](http://progressivewebapps.com/platforms/ios-safari).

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
| `syncMeta` / `outbox` | Device id, cursors, pending sync ops (later full sync) | `deviceId`, `lastPulledSeq`, `clientOpId`, `entityType`, `payload`, `createdAt` | Local meta; outbox rows clear after push |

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
- Backup safety: automatic encrypted snapshot creation/upload retries when online and never blocks reading or reviewing; manual JSON export/restore stays available; failed AI requests never fail a backup or vice versa.
- Install prompt: encourage installation before first review so iOS uses standalone storage semantics; display the install state in settings.

### Server metadata in Neon PostgreSQL (approved)

Neon PostgreSQL is present from Milestone 1 through Drizzle ORM and Drizzle Kit ([ADR-0008](../adr/0008-neon-and-drizzle.md)). Keep server database code in `packages/db` and run migrations with Drizzle Kit. The database stores only server metadata:

- Better Auth tables: `user`, `session`, `account`, and `verification` (later `passkey`).
- `backup_snapshots`: metadata for a versioned encrypted snapshot, such as `id`, `user_id`, `device_id`, version/timestamp, R2 object key, size, content hash, encryption metadata, schema/app version, status, and timestamps. It stores no snapshot content.
- `usage_events`: AI usage metadata such as `id`, `user_id`, `request_id` (unique for idempotency), `task`, `provider`, `model`, `input_tokens`, `output_tokens`, `cost_micros`, and `created_at`. It stores no prompts, responses, drafts, or source text.

The schema names and fields above are design proposals until migrations exist; no implementation is included in this repository. Future tables for full sync (`sync_events`, sync snapshots), `push_subscriptions`, media metadata, and jobs arrive only with their milestones. Keep Neon isolated behind `packages/db` repositories, use server-side connection strings with least privilege, and apply migrations once per deploy rather than racing replicas. Neon plan, region, branching, pooling, backup retention, and cost limits remain open.

### Automatic encrypted backup and restore (approved)

Milestone 1 provides **automatic encrypted versioned snapshots in private Cloudflare R2** plus **manual JSON export/restore** ([ADR-0010](../adr/0010-automatic-cloud-backup.md), [ADR-0011](../adr/0011-cloudflare-r2.md)). Backup protects the learner if browser storage is evicted or a device is lost. It is not full sync: it does not merge multiple devices or make the server a searchable copy of learning history. Full sync is later.

Proposed Milestone 1 flow (implementation details marked as design choices remain open where noted):

1. Build a consistent snapshot of local learning data from Dexie.js/IndexedDB using the same versioned export shape as manual JSON export. Include schema/app version, snapshot version/timestamp, and device metadata so a restore can validate compatibility.
2. Encrypt the snapshot payload. The approved decision requires encrypted snapshots and private storage; whether encryption keys are learner-held/client-derived or managed another way, and how recovery works, remain open. R2 must not hold plaintext learner content; Neon holds only metadata.
3. Authenticate the owner through Better Auth and upload to private R2 through Nitro or a short-lived scoped presigned URL. Use immutable/versioned object keys. Exact key naming, bucket layout, and whether upload is proxied or direct are open.
4. Record snapshot metadata in Neon `backup_snapshots` only after a successful upload; clean up orphaned objects if metadata persistence fails. Never store snapshot content in Postgres.
5. Trigger snapshots automatically while the app is active and online after local changes (debounced cadence is open) and provide visible backup status/manual "Back up now". Offline changes queue a pending backup locally. Do not rely on background timers or Background Sync for guaranteed automatic backups, especially on iOS PWAs.
6. Restore: list snapshot metadata through Nitro, choose a version, decrypt and validate the snapshot schema, and apply it to local Dexie storage only after explicit confirmation. Restore is a recovery operation, not a merge; conflict/restore semantics are open. Failures must leave existing local data intact. Manual JSON export/import stays available as a vendor-independent fallback and restore drill.
7. Deletion: deleting backup data or the account removes R2 objects and Neon metadata; retention/version pruning and deletion timing remain open. Encrypted backups that cannot be decrypted without a lost key are unrecoverable, so recovery design must be settled before relying on backup as the only safety net.

Open backup decisions: key management and recovery, retention/versioning policy, snapshot cadence/size limits, restore conflict behavior, R2 lifecycle/budget, and backup failure alerts. Background worker/retention cleanup can arrive later; Milestone 1 does not require a worker.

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

The client assembles the context for each request from local data and a bounded, explicit selection of excerpts. Server routes do not load learner history from anywhere; they validate the payload, enforce limits, call the provider, and return the result. This keeps Mastra's memory, server sessions, Neon metadata, and backup storage out of the learner's authoritative history.

Show the provider, model, and exact excerpt in the request preview or a clear settings panel the first time a remote call is made, and let Bobby disable remote AI per task or globally. Turning off backup or cloud sync must not be presented as making AI local. When local models are added later (for example Ollama behind an allowlisted URL), switching from local to remote processing requires explicit permission.

### Provider routing, secrets, and budgets

Milestone 1 uses a **configurable OpenAI-compatible API** configured entirely server-side ([ADR-0006](../adr/0006-openai-compatible-providers.md)):

- Configure the endpoint, model, and API key through server-side environment/secrets using placeholders such as `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY`. Never prefix a secret with `NUXT_PUBLIC_`, never import it in client code, and never return it in errors or logs. The exact provider, base URL, model, and budget are open decisions to record before implementation.
- Use Mastra's model router or an OpenAI-compatible client behind the task functions. Configure one capable general text model for Milestone 1; add smaller models or routing complexity only if measured.
- Set a provider/gateway hard monthly budget when the provider is chosen, a per-request max output token limit, a request timeout, body-size limits, and a single in-flight tutor/judge request per session. Reject oversized inputs rather than silently truncating source text.
- Record token usage and cost metadata locally per request and in Neon `usage_events` (request id, task, provider, model, token counts, cost, timestamp; never prompt or response content). Do not log prompt or response bodies in production by default; log request id, task, provider, model, latency, token counts, and error class only.

Later (post-M1):

- A server-side task routing table selects provider/model per task with ordered fallback and per-task budgets. Secrets are either server-held managed keys, per-user encrypted keys (envelope encryption with a key from the deployment secret store), or pass-through BYOK sent per request and never persisted. Prefer pass-through or an encrypted vault over plaintext storage; document that browser-side storage of provider keys is not secure against XSS.
- Support OpenAI-compatible gateways and local models only through an **operator-configured allowlist** of base URLs. Do not accept arbitrary provider URLs from the browser; that is an SSRF and data-exfiltration risk.
- Keep a provider abstraction in `packages/ai`; Mastra's model router covers the common case, but task functions are the stable contract used by routes and tests. Moving between local and remote processing requires fresh permission.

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
- Use `requestId` (client-generated per call) in logs and in the Neon `usage_events` ledger for idempotency. No WebSocket infrastructure is needed for text.

## Authentication, security, and privacy

### Milestone 1: Better Auth with GitHub and Google OAuth

- Mount Better Auth at `/api/auth/[...all].ts` via a Nitro handler. Configure **GitHub and Google OAuth** and `BETTER_AUTH_URL` / trusted origins for the deployed origin (Railway custom domain with Cloudflare DNS; local development origin separately). See [ADR-0007](../adr/0007-better-auth-and-oauth.md).
- Store users, accounts, sessions, and verification records in Neon PostgreSQL through the Better Auth Drizzle adapter ([ADR-0008](../adr/0008-neon-and-drizzle.md)). Use database-backed sessions; keep session cookies `HttpOnly`, `Secure`, and `SameSite=Lax`, with sensible cookie/session lifetime. Enable Better Auth rate limiting backed by the database for sensitive operations.
- `requireOwner(event)` calls `auth.api.getSession` and verifies the authenticated email is in the server-side personal allowlist (for example an `ALLOWED_EMAILS` server secret; exact identities open). Check the allowlist on every protected request and sign-in path, not only at callback. Unauthenticated or non-owner requests receive 401/403; the UI offers sign-in and keeps local reading, review, and export usable.
- Keep `BETTER_AUTH_SECRET`, OAuth client IDs/secrets, and allowlist values server-side only. Never expose them through `NUXT_PUBLIC_*`, client bundles, logs, or error responses. Do not build custom password auth, token issuance, or email sending.
- Protect against request forgery with same-origin cookies, Better Auth trusted origins, and no cross-site credentialed CORS. Use a strict CSP and sanitize Markdown rendering (no raw HTML from pasted content).
- Account deletion cascades Better Auth records, backup metadata, usage rows, and R2 snapshot objects (and future sync rows, devices, push subscriptions) with explicit confirmation. Provide full export before deletion.

### Later accounts

Passkeys, magic-link/email OTP, and organizations/roles arrive only when needed for personal convenience or shared/public workspaces. Keep the same `/api/auth/*` mount and client, migrate with Drizzle Kit, and retain GitHub/Google OAuth. For a single-user personal app, per-user ownership suffices; for public multi-user workspaces, use Better Auth's organization plugin or a lightweight membership table and filter every query by the session user.

### Privacy and data boundaries

- Local learning data stays in Dexie.js/IndexedDB unless the learner uses backup or a future sync. Automatic encrypted versioned snapshots go to private Cloudflare R2; Neon stores only account/session, backup metadata, and usage metadata. Remote AI sends only the bounded excerpts shown in the request summary; no background corpus upload.
- Do not persist prompts, responses, drafts, sources, attempts, or other learning content in Neon or logs in Milestone 1. Usage metering stores token counts and model metadata, not content. If error diagnosis later needs samples, make it opt-in and redact.
- Backup, full sync, and remote AI are separate controls and must be explained separately. Turning off backup or sync does not disable remote AI; turning off remote AI does not delete local data. R2 buckets stay private with no public objects; snapshot encryption and recovery details remain open and must not be described as a guarantee until implemented and tested.
- Treat pasted article text as untrusted input. Agents have no tools in Milestone 1, so prompt injection cannot trigger external actions; when tools/integrations/MCP arrive, require explicit permissions and approvals.
- Full sync storage privacy (server-readable sync for search/reports vs client-side encryption) remains a future decision; full sync is not part of Milestone 1.

### Secrets and key handling

- Keep all secrets in server-side deployment settings (Railway variables and/or the deployment secret store): `DATABASE_URL` for Neon, `BETTER_AUTH_SECRET`, OAuth client secrets, allowlist values, AI provider key/base URL/model, and Cloudflare R2 credentials. Use placeholders in docs and examples; never commit real values.
- Use least-privilege Neon and R2 credentials scoped to the app; rotate if exposed. Never log headers, tokens, cookies, keys, or full request bodies containing learner text.
- Backup encryption key management and recovery are open; document the chosen design before implementation. Do not put encryption keys or provider keys in client-visible bundles or URLs.

## Future full sync and media (post-M1)

### Full sync (proposed, not Milestone 1)

Full multi-device sync remains deferred. The earlier proposed event-log design is retained as a starting point for a future decision; it is **not approved Milestone 1 work** and no sync tables are required in Milestone 1. Automatic backup snapshots are not sync and do not merge devices.

If full sync is approved later, keep it boring and inspectable; do not add a CRDT library until conflicts prove painful:

1. Each device writes local mutations as immutable events in an outbox (for example `attempt_recorded`, `decision_recorded`, `xp_awarded`, `expression_saved`, `source_updated`, `conversation_upserted`, `settings_updated`) with client-generated IDs and `client_op_id`.
2. `POST /api/sync/push` sends batches; the server deduplicates by `(device_id, client_op_id)`, appends to `sync_events` in Neon PostgreSQL, and returns the new cursor. Enforce ownership and schema size limits.
3. `GET /api/sync/pull?cursor=` returns events after the cursor in sequence order. The client applies idempotently and stores the new cursor in one local transaction with its own outbox clear.
4. Proposed conflict rules by entity:
   - **Append-only events** (attempts, judgments, decisions, XP, review logs): no conflict; merge by ID. XP has a unique constraint on `attempt_id` to prevent double awards across devices.
   - **Mutable documents** (source text, notes, conversation edits, settings): last-writer-wins by `updatedAt` with `deviceId` tie-break; if two devices changed a large text body within a short window and versions differ from the base, keep the losing version as a visible conflict copy rather than silently discarding it.
   - **Deletes:** tombstones with `deleted_at` so a delete propagates; retention purge later.
5. Triggers: app foreground, after local mutation (debounced while online), `online` event, manual "Sync now", and sign-in. Do not depend on Background Sync because iOS Safari/WebKit does not implement it for PWAs.
6. During a due review, sync can run, but the UI still hides sources and prior notes. Syncing does not expose content in notifications or cached pages.

Proposed future sync schema (not M1): `devices`, `sync_events(seq, user_id, device_id, client_op_id, entity_type, entity_id, op, payload, client_ts, server_ts)` with unique `(device_id, client_op_id)` and index `(user_id, seq)`, optional `sync_snapshots` compaction, and `push_subscriptions`/`jobs` with later features. Sync runs inside Nitro initially; extract a service only if measured event volume warrants it.

### Media and recordings in R2 (future)

Cloudflare R2 already exists in Milestone 1 for encrypted backup snapshots ([ADR-0011](../adr/0011-cloudflare-r2.md)). When audio/video/PDF/EPUB imports or voice recordings arrive later, keep them private and opt-in:

- Store blobs in private R2 under versioned/namespaced keys (`u/{userId}/{kind}/{sha256}.{ext}` or equivalent) and metadata (`media_assets`) in Neon; keep snapshot and media prefixes separate.
- Upload via short-lived scoped presigned URL or Nitro route; download via short-lived presigned GET. Buckets are private; never expose public objects.
- Set per-object retention and deletion jobs; audio recordings default off and require explicit consent per PRD. Keep S3-compatible access behind one storage module.
- Verify current R2 pricing, lifecycle rules, and budgets before rollout; exact retention and cost limits remain open.

## Background jobs, reminders, and notifications

Milestone 1 has **no server-side scheduler**. Review due dates are computed locally from saved/completed timestamps; opening the app recalculates projections. Automatic backup runs in the client/Nitro request path when the app is active and online, not from a background cron. This keeps the app usable offline and avoids auth-coupled cron work.

At M2/M3, when reminders or media processing arrive:

- Use PostgreSQL (Neon) as the job queue. In TypeScript, `pg-boss` or `graphile-worker` is sufficient; if a Go worker is introduced, River offers transactional, Postgres-backed jobs with retries and unique jobs. No Redis unless volume and throughput clearly demand it.
- Start with a single small private worker service (or Railway cron services that exit after short tasks) in the same project/region. Keep jobs idempotent with unique keys and bounded retries; workers never own public auth.
- Web Push: add VAPID keys, a push subscription endpoint, and a service worker `push` handler. On iOS, Web Push requires the PWA to be added to the Home Screen and permission granted from a user gesture. Reminders should be opt-in and only used when sync lets the server know what is due; otherwise prefer in-app due counts.
- Other later jobs: backup retention cleanup, weekly/monthly report snapshots, media transcription/normalization, cleanup of expired recordings and usage rows, and conversation compaction. Run AI tasks inline when the user is waiting; queue only long or scheduled work.

## Future voice and media

Voice is important to the product but explicitly after the text foundation. Design the seam now, implement at M2 after a prototype validates controls and feedback timing.

Recommended first voice shape:

- **Live conversation:** provider realtime speech-to-speech over **WebRTC** in the browser. The browser asks Nitro for a short-lived session; Nitro authenticates the owner, applies rate/minute caps, and mints an ephemeral client secret with the provider using the server-held key. The long-lived provider key never reaches the browser. Audio then flows browser ↔ provider directly for low latency; the server stays out of the media path.
- **Fallback pipeline:** record short clips with MediaRecorder/Web Audio, send to an STT endpoint, generate tutor reply via `packages/ai`, and stream TTS audio back. This is easier to budget and evaluate but has more latency than realtime WebRTC.
- **If self-hosted speech or heavy media processing is required:** add the optional Go worker (`services/worker`) for ffmpeg, whisper.cpp, audio segmentation, and retries, reading jobs from Postgres and writing media to private R2. It remains a private service; Nitro mints client access and owns auth.
- **Storage and privacy:** transcripts may be stored locally as conversation events; raw recordings are off by default, require explicit consent, live in private R2 with retention, and are deletable. Do not send recordings to integrations without per-share consent.
- **Assessment:** voice produces separate listening/speaking evidence; it must not retroactively change text review scores or establish "thinking in English" from a single conversation. Pronunciation/fluency metrics need their own rubric and evidence display.
- **Cost controls:** realtime audio is metered per minute/token and can dwarf all infrastructure costs. Set a hard monthly minute cap, show remaining minutes, default to push-to-talk or short sessions, and make BYOK available for heavy use. Use the provider region closest to the user to control latency.
- **PWA caveats:** microphone permission requires HTTPS and a user gesture; iOS PWA audio session behavior needs real-device testing; background audio is unreliable in installed web apps. Do not promise native-app-grade background listening.

Reference: [OpenAI Realtime WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc) (server mints ephemeral client secrets; WebRTC recommended for browser clients).

## Deployment and operations

### Railway app hosting and Cloudflare DNS

Approved: **Railway hosts the application service and Cloudflare DNS manages DNS** ([ADR-0012](../adr/0012-railway-deployment.md)). The earlier proposal's starting baseline, to confirm rather than treat as approved detail: one Railway project/environment, always-on Hobby plan, Singapore region (`asia-southeast1-eqsg3a`), one custom domain, usage alerts/hard limits. Railway plan, region, domain, and spend limit remain open decisions.

| Milestone | Railway services | External dependencies |
| --- | --- | --- |
| M1 | `web` (Nuxt/Nitro Node service) | Neon PostgreSQL (accounts/sessions, backup metadata, usage), private Cloudflare R2 snapshots, Cloudflare DNS, configured OpenAI-compatible API |
| M2 voice/media | `web` + optional private `worker` | R2 media prefixes and opt-in recordings; same Neon; no Redis initially |
| M3 full sync/workspace | `web` + optional `worker`/cron | Neon sync tables and queue; R2; still no Railway Postgres or Railway Bucket |
| M4 public | Same, possibly multiple `web` replicas | Neon/R2 plans and limits; Railway plan/scale; abuse controls |

Milestone 1 deployment details:

- Build with `nuxt build`; start with `node .output/server/index.mjs`; listen on `$PORT` and host as Railway directs. Node 22 LTS or newer is the working baseline; verify Nuxt and Mastra requirements (Mastra documentation cites Node 22.13 or newer).
- Configure server-side settings only: `DATABASE_URL` (Neon), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, GitHub and Google OAuth client IDs/secrets, `ALLOWED_EMAILS` (placeholder), `AI_BASE_URL`/`AI_MODEL`/`AI_API_KEY` (placeholders), Cloudflare R2 credentials/bucket/key configuration, and backup encryption configuration once designed. Never expose secrets through `NUXT_PUBLIC_*` or client bundles.
- Use a custom domain on Railway with Cloudflare DNS so the PWA origin, cookies, OAuth callbacks, and installed app identity stay stable. Keep one production environment initially; add staging when migrations/backup need isolation. Confirm whether Cloudflare proxy is compatible with SSE/long-lived connections; otherwise use DNS-only. Test SSE on the deployed domain.
- Deploy from GitHub on merge to main. Run Drizzle Kit migrations as an idempotent single-runner release/pre-start step while there is one web replica; never let multiple replicas race migrations. Keep Neon and any worker in a nearby region to limit latency.
- Set Railway, Neon, R2, and AI provider usage alerts and hard limits where available; exact budgets remain open.

### Backups and recovery

- **Milestone 1:** manual versioned JSON export/restore plus automatic encrypted versioned snapshots in private Cloudflare R2, with metadata in Neon. Onboarding should install the PWA to the Home Screen and call `navigator.storage.persist()`. Test export → clear site data → import and snapshot → restore before relying on either; exact restore semantics and encryption key recovery remain open.
- **Neon:** verify the chosen Neon plan's backup/point-in-time recovery, retention, and branching limits before relying on them; keep periodic logical dumps or offsite copies if the chosen plan does not cover the recovery target. Run restore drills into a throwaway database. Retention/recovery budget remains open.
- **R2:** snapshots are encrypted and private; configure lifecycle/retention deliberately once the retention policy is decided. Back up encryption keys and provider/auth secrets in a password manager; losing the secret can invalidate sessions, and losing a backup encryption key can make snapshots unrecoverable.
- **At public launch:** confirm database backup/PITR, snapshot restore drills, account-deletion coverage, and cost limits before inviting others. Full sync is not a backup and does not replace these checks.

### Observability

- Structured JSON logs with `requestId`, route, task, provider, model, status, latency, input/output tokens, and estimated cost. **No prompt or response text, no article content, no API keys, no snapshot content.**
- `/api/health` verifies the process and Neon connectivity without calling AI providers.
- Track AI task latency, error rate, leak-rejection rate, inconclusive rate, and token spend locally and in the Neon usage ledger. Track backup success/failure, snapshot size/version, and restore drills. Weekly review of the first 20 judgments is a product check, not production telemetry.
- Use Railway, Neon, and Cloudflare metrics/log alerts; add a lightweight error tracker (for example Sentry with scrubbed payloads) only if debugging requires it. Mastra Studio/evals can run locally or in development without being exposed in production.

## Costs

Pricing, plan limits, and budgets were not approved as fixed numbers. The earlier Railway figures are preserved in the [proposal archive](ARCHITECTURE-2026-12-24-proposal.md) for history; verify current Railway, Neon, Cloudflare R2/DNS, and provider pricing before committing budgets. AI prices change frequently; use the formula with current provider rates rather than baking model prices into code.

### Infrastructure

| Item | Role in M1 | Budget status / note |
| --- | --- | --- |
| Railway app hosting | Hosts Nuxt/Nitro `web` | Plan/region/spend limit open; earlier baseline was Hobby, Singapore; verify current pricing and always-on/SSE behavior |
| Neon PostgreSQL | Accounts/sessions, backup metadata, usage | Plan/compute/storage/backup retention open; verify current pricing, pooling, and region |
| Cloudflare R2 | Private encrypted snapshot storage | Storage/operations/egress/lifecycle pricing and retention budget open; verify current R2 pricing |
| Cloudflare DNS | DNS for the app domain | Verify plan/features needed; no paid feature approved |
| Configured OpenAI-compatible API | Tutor/explain/scenario/judge tasks | Provider, model, base URL, and hard monthly budget open; usage billed by chosen provider/gateway |
| Domain registration (optional) | Stable PWA origin | ~$10–20/year in earlier planning example; verify registrar pricing |
| Later worker / voice / media | Optional M2/M3+ | Separate decision and budget; do not run idle services |

### AI text usage

Use this model:

`monthly AI cost = (input tokens × input price + output tokens × output price) / 1,000,000`

Illustrative personal usage, not a quote:

- **Light use:** ~5 tutor/explain/judge interactions per day, about 12k input and 1.8k output tokens/day → ~360k input and ~54k output tokens/month. At an illustrative blended rate of $1/1M input and $5/1M output, that is ~$0.63/month. At premium rates of $3/1M input and $15/1M output, ~$1.89/month.
- **Heavy text use:** ~30 tutor turns/day, about 45k input and 6k output tokens/day → ~1.35M input and ~180k output tokens/month. At $1/$5 per 1M that is ~$2.25/month; at $3/$15, ~$6.75/month.

For a single learner, managed text AI is likely single-digit dollars per month with a mid-tier model. The exact provider, model, and cap remain open; set a provider/gateway hard monthly cap and alert thresholds when chosen. If usage approaches the cap, degrade gracefully: smaller model for explanations/scenario drafts, shorter context, or BYOK—never fail an in-progress review without preserving drafts.

### Voice and media (later)

Realtime audio is priced per audio minute or audio token and is the largest cost risk. Budget by minutes, not requests:

`monthly voice cost ≈ daily minutes × 30 × provider rate per minute`

For example, 15 minutes/day at a hypothetical $0.10/minute is ~$45/month; at $0.30/minute it is ~$135/month. Treat those as sizing examples only and verify current provider rates before building. Require a hard monthly voice-minute cap, show remaining minutes, default to short push-to-talk sessions, and allow BYOK for heavy use. Media storage costs and retention budget remain open; transcription compute and model usage dominate.

### Public stage

Plan for additional Neon/R2/Railway capacity, possibly a paid AI allowance or BYOK-only mode, optional email provider, and more storage. Per-user rate limits, quotas, and abuse controls become mandatory once accounts are open. Keep game scores separate from paid/proficiency data.

## Repository layout

Design-only planned layout; no code is created by this document. Use Turborepo + pnpm workspaces (approved, [ADR-0002](../adr/0002-turborepo-and-pnpm.md)). The `@lingora/*` package scope is a recommended default, not an approved decision.

```text
lingora/
├─ docs/
│  ├─ engineering/ARCHITECTURE.md
│  └─ adr/                           # 0001–0012 accepted ADRs + index
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
├─ apps/
│  └─ web/                           # Nuxt 4 + Vue 3 + TypeScript PWA + Nitro server
│     ├─ app/
│     │  ├─ pages/                   # Home, Library, Reader, Review, Feedback, Insights
│     │  ├─ components/              # shell, reader, tutor pane, review composer, Reka/Tailwind UI
│     │  ├─ composables/             # Dexie/IndexedDB access, AI client, backup client, PWA install/update
│     │  └─ stores/                  # UI/projection state only
│     ├─ server/
│     │  ├─ api/
│     │  │  ├─ auth/[...all].ts      # Better Auth handler (GitHub + Google OAuth, DB sessions)
│     │  │  ├─ ai/                   # explain, scenario, tutor (SSE), judge
│     │  │  ├─ backup/               # M1 snapshot metadata + upload/download routes
│     │  │  ├─ voice/session.post.ts # [M2] ephemeral realtime token
│     │  │  └─ sync/                 # [later] full-sync push/pull
│     │  ├─ utils/                   # requireOwner, AI gateway, backup gateway, rate limits
│     │  └─ routes/                  # health, etc.
│     ├─ public/                     # PWA icons, static assets
│     ├─ nuxt.config.ts
│     └─ tests/                      # Playwright PWA + flow tests
├─ packages/
│  ├─ core/                          # pure domain: schemas, policy, scheduler, XP, ids, time
│  │  └─ tests/                      # Vitest: boundaries, failures, clock, policy versions
│  ├─ ai/                            # Mastra agents/tasks, prompts, Zod outputs, OpenAI-compatible config
│  └─ db/                            # M1 Neon/Drizzle schema, Drizzle Kit migrations, repositories
├─ services/
│  └─ worker/                        # [later] optional TS worker; Go only if justified
├─ .github/workflows/                # CI recommended default; not yet implemented
└─ .agents/                          # future orb setup/resume scripts when implementation starts
```

Rules for contributors:

- `packages/core` imports no Vue, Nitro, Dexie, Node, or network code. It is the single place for scheduling and schema validation and is tested first.
- `packages/ai` is server-only. Prompts and model names live in versioned files; each task export has input/output schemas and a fake provider for tests.
- `apps/web` owns Dexie.js/IndexedDB and UI. It calls task and backup endpoints; it never contains provider/Neon/R2 secrets or SDK calls in client code.
- `packages/db` is server-only in Milestone 1 (Neon PostgreSQL + Drizzle ORM/Kit): accounts/sessions, backup metadata, and usage repositories; it imports `packages/core` for schemas, not UI. `services/worker` and full sync arrive only at their milestones.
- Tests that guard the release: scheduler state transitions and clock boundaries; attempt/XP idempotency under retry; scenario leak rejection; streaming abort/failure; PWA close/reopen with local state; Better Auth allowlist with allowed and rejected GitHub/Google identities; JSON export/import round trip; encrypted snapshot create/restore round trip and failure handling. Playwright covers install/reopen and offline flows; Vitest covers core and AI schema contracts.

## Trade-offs

| Decision | Benefit | Cost / risk | Revisit trigger |
| --- | --- | --- | --- |
| Modular Nuxt/Nitro monolith over separate services or Go | One deploy, one auth boundary, lower solo ops | Tight coupling inside one process; single runtime scaling | Measured concurrency limits, long media/transcription jobs, or team growth → extract worker/Go ([ADR-0001](../adr/0001-modular-monolith.md)) |
| Turborepo + pnpm over npm/yarn/Nx | Fast workspace installs, simple cached task graph | Additional tooling config/cache invalidation concerns | Build graph becomes too complex or cache misses dominate |
| Nuxt/Nitro over separate SPA + API or other framework | Same-origin auth/cookies/SSE, one codebase | Framework coupling; Node runtime required | Runtime constraints or team preference change ([ADR-0003](../adr/0003-nuxt-and-nitro.md)) |
| Reka UI + Tailwind v4 over a complete component kit/custom CSS | Accessible headless primitives plus design-system utilities | Wrapper components and token/test work; utility class discipline | Accessibility or design-system mismatch ([ADR-0004](../adr/0004-reka-ui-and-tailwind.md)) |
| Local-first Dexie state + encrypted backup over server-first sync | Offline, privacy, fast; Neon stores only metadata | Device storage eviction risk; restore drills and key recovery required | Multi-device editing or zero-loss sync becomes a launch need ([ADR-0009](../adr/0009-local-first-storage.md), [ADR-0010](../adr/0010-automatic-cloud-backup.md)) |
| Automatic encrypted R2 snapshots over manual export only | Automatic safety net without full sync complexity | Key recovery, retention, storage cost, and restore semantics must be solved | Recovery requirements exceed snapshot/restore model or budgets tighten |
| Neon PostgreSQL + Drizzle over no DB/Railway Postgres/Prisma | DB available M1 for auth/backup metadata/usage; SQL-first TS ORM and migrations | Additional vendor and ops surface; plan/region/backup limits to manage | Pricing, region, or operational fit changes ([ADR-0008](../adr/0008-neon-and-drizzle.md)) |
| Better Auth database sessions + GitHub/Google OAuth allowlist over stateless/custom auth | Maintained auth, revocation, two sign-in options, server allowlist | OAuth app and allowlist lockout risk; auth tables to operate | Need passkeys/organizations later; lockout risk unacceptable ([ADR-0007](../adr/0007-better-auth-and-oauth.md)) |
| Mastra as in-process library over standalone Mastra server | Keeps routing/auth/SSE in Nitro; typed tasks/structured output | Framework coupling and bundle size; API churn | Multi-step server workflows/evals need durable Mastra storage; isolate from learner data ([ADR-0005](../adr/0005-mastra-ai-orchestration.md)) |
| Configurable OpenAI-compatible API over vendor-locked SDK | Provider/gateway flexibility; one task contract | Compatibility differences; provider/model/budget still open | Need multi-provider routing/fallbacks/BYOK/local models ([ADR-0006](../adr/0006-openai-compatible-providers.md)) |
| POST SSE over WebSocket for text | Simple, proxy-friendly, fetch/AbortController | One-way; reconnect manual | Live voice or bidirectional collaboration → WebRTC/WebSocket at M2 |
| Event-log sync + LWW vs CRDT (future) | Simple to reason about; immutable attempts never conflict | Concurrent text edits need conflict copies | Frequent multi-device editing of same notes → richer merge/CRDT |
| Postgres queue over Redis/BullMQ (future) | One fewer service; transactional enqueue | Lower throughput ceiling; fine for personal scale | High job volume/throughput → dedicated queue |
| Cloudflare R2 over Railway Buckets/S3 | Private S3-compatible storage aligned with Cloudflare DNS; later media | Additional vendor credentials/lifecycle and budget to manage | Pricing/egress or consolidation changes ([ADR-0011](../adr/0011-cloudflare-r2.md)) |
| Railway app hosting + Cloudflare DNS over Fly/Vercel/edge | Simple always-on Node hosting; Cloudflare DNS alignment | Region/plan/proxy/SSE behavior to validate | Need global edge/multi-region or Railway constraints block SSE ([ADR-0012](../adr/0012-railway-deployment.md)) |

## Milestones and scope

### M1 — Personal web app, PWA, and encrypted backup (approved architecture)

Approved stack and platform:
- Turborepo + pnpm workspace; Nuxt 4 + Vue 3 + TypeScript + Nitro modular monolith; Reka UI + Tailwind CSS v4 with no purple.
- Better Auth with GitHub and Google OAuth, personal allowlist, database-backed sessions in Neon PostgreSQL; Drizzle ORM + Drizzle Kit schema for accounts/sessions, backup metadata, and usage.
- Dexie.js/IndexedDB local learning data; pure `packages/core` policy, clock, and projection; manual JSON export/restore.
- Automatic encrypted versioned snapshots in private Cloudflare R2 plus restore flow; full sync remains later.
- Mastra server-side in process; configurable OpenAI-compatible API with server-side secrets; exact provider/model/budgets open.
- Railway app hosting; Cloudflare DNS. Go, Redis, a background worker, and standalone Mastra server are not in M1.

Product scope from the approved PRD and Learning Engine:
- Nuxt app shell + installable PWA (`display: standalone`, shell caching, offline reading/history, install prompt).
- Paste text/Markdown source, preserve reading position, select expression, structured explanation with simpler example and Chinese help on demand, save phrase with sentence/source/meaning.
- Tutor chat (streamed) with natural recast, inspect/dismiss correction, retry preserving draft.
- Scenario generation with leak checks and private sample answer; review screen hiding source/prior notes; draft autosave, freeze, hint, skip, provider-failure state, attempts/decisions/XP projections.
- Structured `judgeReview` with conservative outcome enum; deterministic interval mapping; basic Insights with independent/assisted/clear-miss/inconclusive/skip/failure counts and "insufficient evidence" when denominator is zero; basic XP once per completed review.
- Same-origin Nitro gateway with request limits, timeouts, SSE abort, scrubbed logs, health check, and usage metadata.

**Explicitly not in M1:** full cloud sync/conflict merge, live voice/audio, media imports, browser extension, Anki/Obsidian/Notion integrations, public leaderboards/multi-user workspaces, MCP/integrations, local models, BYOK vault/pass-through, standalone Mastra server/Mastra memory storage, Go service, Redis, background worker.

**Engineering defaults (recommended, not approved):** `@lingora/*` package scope, strict TypeScript, ESM, Lucide Vue, VueUse, Pinia, Zod, date-fns, unified/remark/rehype, Nuxt i18n, Vitest, Vue Test Utils, Playwright, ESLint, Prettier, Lefthook, GitHub Actions, Renovate, Conventional Commits. Confirm before implementation.

### M2 — Listening and speaking

- Provider realtime WebRTC voice with ephemeral client secret from Nitro; cost/minute caps; push-to-talk option.
- STT → tutor → TTS fallback evaluated against realtime; transcript stored locally; raw recording opt-in.
- Private R2 prefixes for audio/media; retention and delete controls; optional worker (TS first; Go for media/ffmpeg/self-hosted STT if justified).
- Separate speaking/listening evidence views; no mixing with text review scores.

### M3 — Connected workspace and full sync

- Full sync protocol (still subject to approval) with cursors, conflict copies, tombstones, export/delete; sync UI and last-synced/error states. Neon PostgreSQL already exists from M1; Drizzle migrations extend it.
- Web Push (installed PWA only) with VAPID; Postgres-backed queue/worker; optional cron for retention/dumps.
- Broader imports (URLs, PDFs, EPUBs, audio/video where permitted), folders/tags/collections, search, knowledge links/encounters, reports, conversation history, game mechanics beyond basic XP.
- Integration/export adapters (Anki, Obsidian, Notion) with explicit per-item sharing consent; passkeys/magic link and optional devices list as needed.

### M4 — Public readiness

- Multi-user isolation, organization/workspace roles if needed, quotas and abuse controls, deletion/export, moderation policy.
- Backup/PITR verification, restore drills, cost controls; provider routing with fallbacks and BYOK vault.
- Opt-in rankings/leaderboards, MCP connections with permission scopes, browser capture extension, local model option, production evals.

## Risks and mitigations

| Risk | Impact | Mitigation | Verification |
| --- | --- | --- | --- |
| Model misjudges valid paraphrase or unclear use | Wrong schedule and eroded trust | Conservative outcome schema, local policy caps assistance, default inconclusive on uncertainty, manual review of first 20, append-only overrides | Golden-set evals; manual review log; inspect decision reasons |
| Scenario leaks target or near-synonym | Invalid review evidence | Deterministic target/lemma leak checks, private sample answer, replacement once, neutral fallback; mark leaked prompt invalid | Leak tests in `packages/core`; sample first scenarios manually |
| iOS/PWA storage evicted or user clears data | Lost learning history | Install-first onboarding, `display: standalone`, `storage.persist()`, manual JSON export/restore, automatic encrypted R2 snapshots, restore drills | Export/import and snapshot restore round trips; reinstall test on real iPhone |
| Backup encryption key lost or snapshot cannot be restored | Recovery fails despite stored object | Settle key management/recovery before implementation; test restore drills; retain manual JSON export option | Documented recovery drill; restore test with wrong/missing key; backup failure alert |
| Neon or R2 outage/misconfiguration | Auth/backup metadata or snapshots unavailable; local work continues | Local-first reads/reviews; least-privilege credentials; health check; migrations once; verify Neon backup/PITR; R2 lifecycle/restore drills | Health checks, migration/restore rehearsal, outage behavior test |
| Auth allowlist lockout or wrong owner allowed | Blocked AI/backup or exposed access | Configure both GitHub and Google OAuth, server-side allowlist on every request/sign-in, test rejection, document recovery path, use DB sessions | Auth integration test with allowed and non-allowed identities |
| SSE buffered or cut by proxy/timeouts | Tutor appears broken | Correct SSE headers, compression off, heartbeats, server timeout, AbortSignal; test through Cloudflare DNS/proxy and Railway domain | End-to-end streaming test on deployed URL |
| AI or voice cost spike | Bill shock or abuse | Provider/gateway hard cap when configured, request size/token/time limits, concurrency limits, usage ledger, voice minute cap, BYOK option later | Provider dashboard cap + monthly ledger review |
| Mastra/Nuxt bundling or API drift | Build failures or slow upgrades | Confine imports to `packages/ai`; thin task interface; externalize server deps; pin versions | CI build + contract tests with fake provider |
| Full sync conflicts or duplicate XP | Corrupted progress | Deferred until sync design approved; append-only events, unique `(attempt_id)` XP, conflict copies, tombstones, export | Multi-device offline conflict tests before enabling sync |
| Prompt injection from pasted text or tools | Data exfiltration or unwanted actions | No tools in M1; treat source as data; strict CSP; later tools require explicit approvals/allowlists | Security review before any integration/MCP launch |
| Scope creep into voice/media/full sync early | M1 never validates the return loop | Milestone gates, release test, explicit not-in-M1 list | Review against M1 release test before adding scope |

## Architecture decision records (accepted)

All twelve Milestone 1 architecture decisions are accepted as of 24 December 2026 and recorded in separate files under [`docs/adr/`](../adr/README.md). Each record contains status, context, decision, alternatives considered, rationale, consequences, and its relationship to earlier proposal numbering. The full superseded proposal is archived at [ARCHITECTURE-2026-12-24-proposal.md](ARCHITECTURE-2026-12-24-proposal.md).

| ADR | Title | Status | Decision summary |
| --- | --- | --- | --- |
| [ADR-0001](../adr/0001-modular-monolith.md) | Modular monolith | Accepted | One modular Nuxt/Nitro monolith; defer Go and extract services only on measured need |
| [ADR-0002](../adr/0002-turborepo-and-pnpm.md) | Turborepo and pnpm | Accepted | Turborepo + pnpm workspaces for monorepo tasks and dependencies |
| [ADR-0003](../adr/0003-nuxt-and-nitro.md) | Nuxt and Nitro | Accepted | Nuxt 4 + Vue 3 + TypeScript with Nitro server routes in one deployable |
| [ADR-0004](../adr/0004-reka-ui-and-tailwind.md) | Reka UI and Tailwind | Accepted | Reka UI primitives + Tailwind CSS v4 implementing Design System v1.0; no purple |
| [ADR-0005](../adr/0005-mastra-ai-orchestration.md) | Mastra AI orchestration | Accepted | Mastra server-side in process inside `packages/ai`; no Mastra server/memory store in M1 |
| [ADR-0006](../adr/0006-openai-compatible-providers.md) | OpenAI-compatible providers | Accepted | Configurable OpenAI-compatible API with server-side secrets; provider/model/budgets open |
| [ADR-0007](../adr/0007-better-auth-and-oauth.md) | Better Auth and OAuth | Accepted | Better Auth with GitHub + Google OAuth, personal allowlist, DB-backed sessions |
| [ADR-0008](../adr/0008-neon-and-drizzle.md) | Neon and Drizzle | Accepted | Neon PostgreSQL from M1 with Drizzle ORM + Drizzle Kit for accounts/sessions, backup metadata, usage |
| [ADR-0009](../adr/0009-local-first-storage.md) | Local-first storage | Accepted | Dexie.js/IndexedDB owns local learning data; manual JSON export/restore; full sync later |
| [ADR-0010](../adr/0010-automatic-cloud-backup.md) | Automatic cloud backup | Accepted | Automatic encrypted versioned snapshots to private Cloudflare R2 + manual JSON export/restore |
| [ADR-0011](../adr/0011-cloudflare-r2.md) | Cloudflare R2 | Accepted | Private Cloudflare R2 for encrypted snapshots in M1 and later opt-in media |
| [ADR-0012](../adr/0012-railway-deployment.md) | Railway deployment | Accepted | Railway app hosting with Cloudflare DNS; plan/region/domain details open |

Retained architecture rules that are not one of the 12 ADRs include the deterministic versioned review policy in `packages/core`, POST SSE for tutor text with validated JSON for structured tasks, the future full-sync proposal, background jobs/voice guidance, and the recommended engineering defaults. They remain in this document and `LEARNING_ENGINE.md`; they are not renumbered as ADRs.

### Reconciliation with earlier proposed ADRs

Old proposed ADR numbers 001–012 are retired; do not use them for current decisions. The earlier proposed wording is preserved below under “Superseded proposed ADRs (historical)” and in the archive.

| Earlier proposal | Disposition | Current record |
| --- | --- | --- |
| Proposed ADR-001: Device owns learning state | Reissued and expanded; local learning data remains in Dexie.js/IndexedDB, backup added | [ADR-0009](../adr/0009-local-first-storage.md), [ADR-0010](../adr/0010-automatic-cloud-backup.md) |
| Proposed ADR-002: One Nuxt/Nitro deployable; defer Go | Split into modular monolith and Nuxt/Nitro decisions; Go remains deferred | [ADR-0001](../adr/0001-modular-monolith.md), [ADR-0003](../adr/0003-nuxt-and-nitro.md) |
| Proposed ADR-003: Mastra server-only library | Reissued as server-side in-process orchestration | [ADR-0005](../adr/0005-mastra-ai-orchestration.md) |
| Proposed ADR-004: Better Auth stateless gate; DB sessions at M3 | Superseded: M1 now uses DB-backed sessions in Neon with GitHub + Google OAuth and personal allowlist | [ADR-0007](../adr/0007-better-auth-and-oauth.md), [ADR-0008](../adr/0008-neon-and-drizzle.md) |
| Proposed ADR-005: Deterministic review policy | Retained as architecture/design rule; not reissued as one of the 12 ADRs | `packages/core` policy section and `LEARNING_ENGINE.md` |
| Proposed ADR-006: POST SSE + validated JSON | Retained as request/streaming design rule; not reissued as one of the 12 ADRs | Streaming protocol section |
| Proposed ADR-007: Railway Hobby in Singapore; no DB in M1 | Superseded by Railway hosting + Cloudflare DNS; database decision moved to Neon from M1; plan/region open | [ADR-0012](../adr/0012-railway-deployment.md), [ADR-0008](../adr/0008-neon-and-drizzle.md) |
| Proposed ADR-008: M3 sync event log | Deferred; full sync is later and not approved M1 work | Future full sync section (proposal) |
| Proposed ADR-009: No object storage until media; Railway Buckets | Superseded: private Cloudflare R2 from M1 for encrypted snapshots and later media | [ADR-0011](../adr/0011-cloudflare-r2.md), [ADR-0010](../adr/0010-automatic-cloud-backup.md) |
| Proposed ADR-010: Background jobs on Postgres; Go optional | Deferred; no worker in M1; future queue/worker guidance retained | Background jobs section |
| Proposed ADR-011: Voice provider-direct WebRTC | Deferred to M2 design guidance; not one of the 12 M1 ADRs | Future voice and media section |
| Proposed ADR-012: Server-held managed key + limits; routing/BYOK later | Reissued as configurable OpenAI-compatible API with server-side secrets; routing/BYOK/local later | [ADR-0006](../adr/0006-openai-compatible-providers.md) |

New decisions without an old proposed ADR predecessor are Turborepo + pnpm ([ADR-0002](../adr/0002-turborepo-and-pnpm.md)), Reka UI + Tailwind ([ADR-0004](../adr/0004-reka-ui-and-tailwind.md)), Neon + Drizzle ([ADR-0008](../adr/0008-neon-and-drizzle.md)), and automatic cloud backup ([ADR-0010](../adr/0010-automatic-cloud-backup.md)).

## Superseded proposed ADRs (historical — old numbering retired)

> Preserved from the earlier proposal for history; full proposal, tables, and citations are archived at [ARCHITECTURE-2026-12-24-proposal.md](ARCHITECTURE-2026-12-24-proposal.md). The heading below originally read “Proposed ADRs”; all statements are superseded by the accepted ADRs above.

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

## Open decisions (current)

| # | Decision | Status / recommendation | Why it matters |
| --- | --- | --- | --- |
| 1 | Exact AI provider, base URL, model, and task/request limits | Open — record when chosen; use configurable OpenAI-compatible endpoint with server-side secrets | Sets quality, latency, compatibility, and request behavior without changing task contracts |
| 2 | AI budgets and spend caps | Open — set hard provider/gateway monthly cap and alert thresholds when provider is chosen | Prevents bill shock; exact monthly/per-task budgets were not approved |
| 3 | Backup encryption key management and recovery | Open — approved encrypted snapshots; key lifecycle, learner-held vs managed key, and recovery/restore authorization must be designed and tested | A lost key can make snapshots unrecoverable; recovery is part of the safety net |
| 4 | Backup retention, versioning cadence, and restore semantics | Open — decide retention/version pruning, automatic snapshot cadence, size limits, and whether restore replaces local data or merges | Prevents unbounded storage and silent data loss; backup is not full sync |
| 5 | Neon plan, region, pooling/branching, and backup/PITR retention | Open — verify current pricing/features before setup; test restore drills | Affects auth availability, recovery, latency, and cost |
| 6 | Railway plan, region, custom domain, spend limit, and Cloudflare proxy mode | Open — earlier baseline was Railway Hobby, Singapore, one project/domain; confirm pricing and SSE behavior through Cloudflare proxy | Prevents bill surprises, stabilizes PWA origin/cookies, and protects streaming |
| 7 | Cloudflare R2 bucket/layout, lifecycle, and budget | Open — snapshots in M1, media prefixes later; verify current pricing/lifecycle | Storage/retention/deletion and cost controls |
| 8 | Personal allowlist identities and OAuth lockout recovery | Open — exact GitHub/Google accounts/emails, OAuth app ownership, and what to do if both providers fail | Prevents lockout and unauthorized access; keep allowlist server-side |
| 9 | Inconclusive retry interval: 1 day (research) or 2 days (prototype)? | Open — confirm before coding `policy.v1`; keep it a config value either way | Affects due wording, tests, and pilot interpretation; sources currently differ |
| 10 | Full sync timing, protocol, and privacy mode | Deferred (later) — proposed event-log/LWW design is not approved M1 work; decide server-readable vs client-side encrypted sync then | Full sync is later than backup and needs its own design/approval |
| 11 | Worker extraction, Go trigger, and voice prototype shape/minute budget | Deferred (later) — no worker/Go in M1; revisit only on measured media/voice/concurrency need | Keeps M1 runtime simple and avoids idle services/cost risk |
| 12 | Engineering defaults | Recommended, not approved — confirm `@lingora/*`, strict TS, ESM, Lucide Vue, VueUse, Pinia, Zod, date-fns, unified/remark/rehype, Nuxt i18n, Vitest, Vue Test Utils, Playwright, ESLint, Prettier, Lefthook, GitHub Actions, Renovate, Conventional Commits | Implementation tooling choices remain recommendations until confirmed |

## Earlier open decisions (historical — from the superseded proposal)

> Preserved from the earlier proposal for history. Several items above are resolved by the approved architecture (backup in M1, Neon from M1, GitHub + Google OAuth, OpenAI-compatible provider, Go deferred). The old table is retained below with its original wording.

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

Current architecture and implementation references:

- Repository: [README](../../README.md), [AGENTS](../../AGENTS.md), [PRD](../product/PRD.md), [Learning engine](LEARNING_ENGINE.md), [Design system](../design/DESIGN.md), [ADR index](../adr/README.md), [architecture proposal archive](ARCHITECTURE-2026-12-24-proposal.md).
- Approved stack: Turborepo ([docs](https://turborepo.com/docs)), pnpm workspaces ([docs](https://pnpm.io/workspaces)), Reka UI ([docs](https://reka-ui.com/)), Tailwind CSS v4 ([docs](https://tailwindcss.com/docs)), Neon ([docs](https://neon.com/docs)), Drizzle ORM ([docs](https://orm.drizzle.team/docs/overview)), Drizzle Kit ([docs](https://orm.drizzle.team/docs/kit-overview)), Cloudflare R2 ([docs](https://developers.cloudflare.com/r2/), [pricing](https://developers.cloudflare.com/r2/pricing/)), Cloudflare DNS ([docs](https://developers.cloudflare.com/dns/)), OpenAI API reference ([docs](https://platform.openai.com/docs/api-reference)).
- Product constraints and research: [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4), [Research container](https://app.notion.com/p/4401bd17ad888156956cd634cb3e352d), [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b), [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf).
- Design and prototype: [Accepted prototype v2](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1), [IA and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1), [Design System v1.0](https://app.notion.com/p/4401bd17ad888196bb9acf94f4c785dc).

Historical proposal references retained below:

- Product: [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4), [Research container](https://app.notion.com/p/4401bd17ad888156956cd634cb3e352d), [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b), [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf)
- Design: [Accepted prototype v2](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1), [IA and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1)
- Nuxt: [server engine and streaming](https://nuxt.com/docs/4.x/guide/concepts/server-engine), [Docker/Node deployment](https://nuxt.com/deploy/docker), [@vite-pwa/nuxt](https://github.com/vite-pwa/nuxt), [Nuxt PWA guide](https://www.pwa.live/learn/nuxt-pwa)
- Mastra: [deployment](https://mastra.ai/docs/deployment/overview), [server adapters](https://mastra.ai/docs/server/server-adapters), [memory](https://mastra.ai/docs/memory/overview), [storage](https://mastra.ai/docs/storage/overview), [model providers](https://mastra.ai/docs/getting-started/model-providers), [structured output](https://mastra.ai/docs/agents/structured-output)
- Better Auth: [Nuxt integration](https://better-auth.com/docs/integrations/nuxt), [session management](https://better-auth.com/docs/concepts/session-management), [PostgreSQL adapter](https://better-auth.com/docs/adapters/postgresql), [rate limit](https://better-auth.com/docs/concepts/rate-limit), [organization plugin](https://better-auth.com/docs/plugins/organization)
- Railway: [pricing](https://railway.com/pricing), [regions](https://docs.railway.com/deployments/regions), [Postgres backups](https://docs.railway.com/guides/postgres-backups-restores), [storage buckets](https://railway.com/features/storage-buckets), [cron jobs](https://docs.railway.com/guides/cron-jobs), [private networking](https://docs.railway.com/networking/private-networking), [app sleeping](https://docs.railway.com/reference/app-sleeping)
- Storage: [MDN quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [PWA storage on iOS](http://progressivewebapps.com/platforms/ios-safari)
- Jobs and voice: [River](https://riverqueue.com/), [OpenAI Realtime WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc)


