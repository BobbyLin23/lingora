# ADR-0001: Modular monolith

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 architecture and planned repository boundaries; documentation only  
**Related:** [ADR-0003](0003-nuxt-and-nitro.md), [ADR-0005](0005-mastra-ai-orchestration.md), [ADR-0007](0007-better-auth-and-oauth.md), [ADR-0008](0008-neon-and-drizzle.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** Replaces the single-deployable and Go-deferral portions of the earlier proposed ADR-002; Go remains deferred.

## Context

Lingora's Milestone 1 is a personal, text-first PWA with a small set of authenticated server operations: Better Auth, AI task gateway, backup metadata/upload, and health checks. A single learner uses it initially. The main workflow works offline from Dexie.js/IndexedDB, and full multi-device sync is deferred. Future work (voice, media processing, full sync, public multi-user readiness) may require more compute but does not exist yet.

Adding separate auth, AI, sync, and worker services in Milestone 1 would create multiple deploy targets, duplicate or complicate session verification, add service networking and tracing, and slow local development. A second language/runtime such as Go has no Milestone 1 workload that needs it.

## Decision

Build Milestone 1 as a **modular monolith**: one Nuxt 4/Nitro application service deployed on Railway, organized into explicit internal modules/packages:

- `apps/web` owns the Vue UI, PWA shell, routes, auth handler, AI gateway, backup endpoints, and request validation.
- `packages/core` owns pure TypeScript domain code (Zod schemas, IDs, clock abstraction, review policy, XP rules, sync event shapes) with no network, database, IndexedDB, or framework imports.
- `packages/ai` owns server-only Mastra task orchestration, prompts, structured outputs, and OpenAI-compatible configuration; it has no route or storage ownership.
- `packages/db` owns server-only Drizzle schema, Drizzle Kit migrations, and repositories for accounts/sessions, backup metadata, and usage.
- `services/worker` is reserved as an optional private worker for later queued/media/voice/retention work; it is not part of Milestone 1.

Keep auth, AI, and backup operations inside the Nitro process behind module boundaries. **Defer Go** and any background worker until a measured workload justifies them. If extraction becomes necessary, a private Railway worker can consume Postgres-backed jobs; introduce Go only for a concrete media/voice workload, and never make a worker the public auth boundary.

## Alternatives considered

- **Microservices or service-per-concern from Milestone 1:** separate auth, AI, database, and sync services would isolate failures but multiply deploys, secrets, networking, tracing, and auth boundaries for a single-user app.
- **Nuxt + Go service from day one:** Go suits long-lived binary/media processing and high-concurrency plumbing, but no Milestone 1 task needs it; it adds a second toolchain and deployment surface.
- **Standalone Mastra server:** adds another HTTP boundary even though Nitro already owns routing, auth, cookies, SSE, and request limits; Mastra can run server-side in process.
- **Serverless/edge functions for everything:** complicates Node/Mastra compatibility, long-lived SSE, and consistent runtime behavior compared with one Railway Node service.
- **Modular monolith (chosen):** keeps one deploy and simple ops while preserving package seams for later extraction.

## Rationale

One deployable gives the solo project one auth boundary, one origin, one session cookie model, one streaming path, and lower operational overhead. Package boundaries preserve testability and let the deterministic core run in the browser, server routes, and tests. Keeping Go and worker services out of Milestone 1 prevents idle infrastructure and lets extraction be driven by measured need.

## Consequences

- Milestone 1 has one Node service to build, deploy, monitor, and secure; scaling is initially vertical/one process.
- Module boundaries must be enforced by package layout and imports; otherwise the monolith degenerates into tangled code. `packages/core` stays I/O-free and `packages/ai`/`packages/db` stay server-only.
- A process-level failure can affect auth, AI, and backup routes together; health checks, timeouts, and clear error envelopes matter.
- Extracting a worker or Go service later requires an explicit authenticated boundary, job schema, and measured trigger; it should not be started preemptively.
- Related decisions: Nuxt/Nitro ([ADR-0003](0003-nuxt-and-nitro.md)), in-process Mastra ([ADR-0005](0005-mastra-ai-orchestration.md)), Better Auth in Nitro ([ADR-0007](0007-better-auth-and-oauth.md)), Neon/Drizzle ([ADR-0008](0008-neon-and-drizzle.md)), and Railway hosting with Cloudflare DNS ([ADR-0012](0012-railway-deployment.md)).

## Open items

- Define the measured trigger for extracting a worker or introducing Go (queue depth, media/voice duration, CPU/memory, or streaming concurrency).
- Confirm worker extraction is private-only and never owns public ingress or learner source-of-truth data.
