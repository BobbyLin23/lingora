# ADR-0002: Turborepo and pnpm

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 workspace and build orchestration; documentation only  
**Related:** [ADR-0003](0003-nuxt-and-nitro.md), [ADR-0005](0005-mastra-ai-orchestration.md), [ADR-0008](0008-neon-and-drizzle.md)  
**Reconciles:** New decision; the earlier proposal suggested pnpm workspaces and deferred Turborepo until build orchestration became slow.

## Context

The planned repository has multiple packages and apps: `apps/web` (Nuxt/Nitro), `packages/core`, `packages/ai`, `packages/db`, and later an optional worker or shared UI package. The project is maintained by a solo developer and will run repeated install, build, type-check, lint, test, and migration tasks locally and in CI. A simple workspace with deterministic dependency resolution and task caching is more valuable than a large build system.

## Decision

Use **pnpm workspaces** for dependency management and **Turborepo** for monorepo task orchestration and caching.

- Commit `pnpm-lock.yaml` and `pnpm-workspace.yaml`; use frozen installs in CI.
- Define workspace packages under `apps/` and `packages/` with `package.json` scripts for build/test/lint/type-check.
- Add `turbo.json` with explicit task graphs, inputs, outputs, and cache settings for build, lint, test, and type-check tasks.
- Keep secrets and local environment files out of cached outputs and task inputs.
- Pin the Node runtime baseline for local/CI/Railway and verify Nuxt/Mastra requirements when implementation is authorized.

The package naming scope `@lingora/*`, strict TypeScript, ESM, and specific lint/test tooling are **recommended engineering defaults**, not decisions of this ADR; confirm them separately before implementation.

## Alternatives considered

- **pnpm workspaces without Turborepo:** sufficient at first, but repeated builds/tests across packages lose task-graph caching and parallel orchestration.
- **npm or Yarn workspaces:** workable, but pnpm provides efficient content-addressable storage and strict workspace dependency resolution.
- **Nx:** powerful generator/plugin ecosystem, but heavier configuration and concepts than a small Nuxt/TypeScript monorepo needs.
- **Separate repositories per package:** simplifies per-package isolation but makes shared schema/domain changes and coordinated releases harder for a solo project.
- **Turborepo + pnpm (chosen):** simple task graph/caching with low overhead and good Node/Nuxt compatibility.

## Rationale

Turborepo adds local/optional remote caching and a task graph without replacing pnpm's workspace model. pnpm keeps dependency installation fast and deterministic. Together they support the modular monolith packages and future worker without forcing a custom build system. The earlier proposal's “add Turborepo only if slow” caution is resolved in favor of making task orchestration explicit from the start.

## Consequences

- Contributors and CI use pnpm and Turbo commands; npm/yarn lockfiles should not coexist.
- `turbo.json` must define correct inputs/outputs and environment dependencies; wrong caching can hide changed outputs or leak environment values into caches.
- Remote caching is optional and not required; if enabled later, no secrets or learner data may enter cached artifacts.
- Adding a package requires updating workspace/task configuration and dependency boundaries.
- Engineering defaults such as `@lingora/*`, strict TypeScript, ESM, ESLint, Prettier, Lefthook, GitHub Actions, Renovate, Conventional Commits, Vitest, Vue Test Utils, and Playwright remain recommendations to confirm, not approved by this record.

## Open items

- Confirm the exact Node version baseline and CI matrix.
- Decide package names under the recommended `@lingora/*` scope when implementation starts.
- Decide whether remote Turbo caching is ever enabled and, if so, its access controls.
