# ADR-0005: Mastra AI orchestration

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 server-side AI orchestration; documentation only  
**Related:** [ADR-0001](0001-modular-monolith.md), [ADR-0003](0003-nuxt-and-nitro.md), [ADR-0006](0006-openai-compatible-providers.md), [ADR-0009](0009-local-first-storage.md)  
**Reconciles:** Reissues earlier proposed ADR-003; the “server-only library, not a server or memory store” decision remains, now worded as server-side in-process orchestration.

## Context

Lingora's AI layer serves narrow tasks: explain a selection, generate a hidden-target scenario, generate hints, judge a frozen writing attempt, compose feedback, and discuss/retell a source. Each task needs prompt/version control, typed input/output contracts, validation, timeouts, and later task-based routing/evals. Learner history must remain in Dexie.js/IndexedDB; only bounded excerpts go to the configured provider per request. Nitro already owns HTTP routing, authentication, cookies, SSE, and rate limits. A separate AI server would duplicate or complicate those boundaries.

## Decision

Use **Mastra server-side in process** inside `packages/ai`, called from Nitro routes:

- Define tasks/agents, prompts, structured output schemas (Zod), model/provider configuration, and later evals in `packages/ai`.
- Import Mastra as a library inside the Nitro process; do **not** deploy Mastra's standalone server/Hono adapter as a separate service.
- Do **not** use Mastra memory or Mastra storage as the learner's record or a second copy of learning history in Milestone 1. Learner history stays local; only bounded request excerpts are sent to AI tasks.
- Validate every structured output before persistence or UI use; keep deterministic scheduling/XP/evidence decisions in `packages/core`, not Mastra/model output.
- Keep all Mastra imports confined to `packages/ai` behind small task functions so the framework can be upgraded or replaced without touching Vue or Nitro routes.
- Keep tools disabled in Milestone 1; treat pasted source text as untrusted data. Later tools/integrations require explicit permissions and approvals.
- Configure no Mastra server/Durable storage in Milestone 1; add workflows/evals later only if server-side jobs actually need them.

## Alternatives considered

- **Standalone Mastra server:** isolates AI code but adds another deploy, networking, auth verification, and SSE boundary; unnecessary when Nitro already runs Node.
- **Hand-rolled provider SDK calls per route:** simplest initially but repeats prompt/version/schema/routing concerns and makes later evals/fallbacks harder.
- **Other agent/workflow frameworks or hosted orchestration services:** might add hosted memory/tracing, but would complicate local-first privacy and the approved server-side-seam plan.
- **Mastra server-side in process (chosen):** gives typed agents/tasks and structured output while keeping auth/routing/streaming in Nitro.

## Rationale

Mastra provides structured output, model routing, task orchestration, and an evals path in TypeScript while still running inside the existing Nitro Node service. This preserves the modular monolith, avoids a second source of learner truth, and leaves room for later routing/evals. Keeping Mastra behind task functions limits framework coupling.

## Consequences

- Mastra is a framework dependency; version upgrades/API churn must be contained in `packages/ai` and checked with contract tests.
- Bundling/server externalization needs care with Nuxt/Nitro; verify Node 22.13+ compatibility or the chosen versions.
- No Mastra memory/storage means no built-in server-side conversation memory; the client must assemble bounded context and include request IDs/versions.
- Prompt injection risk remains; no tools in Milestone 1 reduces action surface, but pasted text must still be treated as data.
- Later server-side workflows/evals may need durable Mastra storage; keep any such tables isolated from learner data and document/approve them before adoption.
- Provider specifics are governed by [ADR-0006](0006-openai-compatible-providers.md); learner data ownership by [ADR-0009](0009-local-first-storage.md).

## Open items

- Confirm Mastra version and Node compatibility at implementation.
- Decide when/if Mastra workflows/evals run server-side and where isolated eval data lives.
- Define prompt versioning, fake provider, and golden-set eval workflow for contract tests.
