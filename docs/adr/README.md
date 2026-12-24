# Architecture Decision Records

This directory holds Lingora's accepted architecture decision records. The approved Milestone 1 architecture is in [docs/engineering/ARCHITECTURE.md](../engineering/ARCHITECTURE.md). The earlier proposed architecture and ADR-001–ADR-012 wording are preserved in [ARCHITECTURE-2026-12-24-proposal.md](../engineering/ARCHITECTURE-2026-12-24-proposal.md).

**Status legend:** all records below are **Accepted** on 24 December 2026 for Milestone 1. Engineering defaults (such as `@lingora/*`, strict TypeScript, ESM, Lucide Vue, VueUse, Pinia, Zod, date-fns, unified/remark/rehype, Nuxt i18n, Vitest, Vue Test Utils, Playwright, ESLint, Prettier, Lefthook, GitHub Actions, Renovate, and Conventional Commits) are recommendations in `ARCHITECTURE.md`, not ADRs.

## Accepted ADRs

| ADR | Title | Decision summary | Earlier numbering |
| --- | --- | --- | --- |
| [ADR-0001](0001-modular-monolith.md) | Modular monolith | One Nuxt/Nitro monolith; defer Go and extract services only on measured need | Replaces deployable/Go part of old proposed ADR-002 |
| [ADR-0002](0002-turborepo-and-pnpm.md) | Turborepo and pnpm | Turborepo + pnpm workspaces for task orchestration and dependencies | New |
| [ADR-0003](0003-nuxt-and-nitro.md) | Nuxt and Nitro | Nuxt 4 + Vue 3 + TypeScript with Nitro server routes and SSE | Replaces Nuxt/Nitro part of old proposed ADR-002 |
| [ADR-0004](0004-reka-ui-and-tailwind.md) | Reka UI and Tailwind | Reka UI primitives + Tailwind CSS v4 implementing Design System v1.0; no purple | New |
| [ADR-0005](0005-mastra-ai-orchestration.md) | Mastra AI orchestration | Mastra server-side in process in `packages/ai`; no standalone server/memory store | Reissues old proposed ADR-003 |
| [ADR-0006](0006-openai-compatible-providers.md) | OpenAI-compatible providers | Configurable OpenAI-compatible API with server-side secrets; provider/model/budgets open | Reissues old proposed ADR-012 |
| [ADR-0007](0007-better-auth-and-oauth.md) | Better Auth and OAuth | Better Auth with GitHub + Google OAuth, personal allowlist, DB sessions | Supersedes old proposed ADR-004 |
| [ADR-0008](0008-neon-and-drizzle.md) | Neon and Drizzle | Neon PostgreSQL from M1 with Drizzle ORM/Kit for accounts/sessions, backup metadata, usage | New; supersedes old “no DB M1 / Railway Postgres M3” plan |
| [ADR-0009](0009-local-first-storage.md) | Local-first storage | Dexie.js/IndexedDB owns local learning data; manual JSON export/restore; full sync later | Reissues and expands old proposed ADR-001 |
| [ADR-0010](0010-automatic-cloud-backup.md) | Automatic cloud backup | Automatic encrypted versioned snapshots to private R2 + manual JSON export/restore | New; replaces old deferred backup/open decision |
| [ADR-0011](0011-cloudflare-r2.md) | Cloudflare R2 | Private Cloudflare R2 for encrypted snapshots in M1 and later opt-in media | Supersedes old proposed ADR-009 |
| [ADR-0012](0012-railway-deployment.md) | Railway deployment | Railway app hosting + Cloudflare DNS; plan/region/domain details open | Supersedes old proposed ADR-007 |

## Earlier proposed numbering (retired)

The earlier proposal used three-digit IDs `ADR-001` through `ADR-012` inside `ARCHITECTURE.md`. Those numbers are retired and must not be cited for current decisions. The mapping is:

| Earlier proposal | Current disposition |
| --- | --- |
| ADR-001: Device owns learning state in the MVP | Reissued/expanded as [ADR-0009](0009-local-first-storage.md) and [ADR-0010](0010-automatic-cloud-backup.md) |
| ADR-002: One Nuxt/Nitro deployable; defer Go | Split into [ADR-0001](0001-modular-monolith.md) and [ADR-0003](0003-nuxt-and-nitro.md) |
| ADR-003: Mastra is a server-only library | [ADR-0005](0005-mastra-ai-orchestration.md) |
| ADR-004: Better Auth stateless owner gate; DB sessions at M3 | Superseded by [ADR-0007](0007-better-auth-and-oauth.md) and [ADR-0008](0008-neon-and-drizzle.md) |
| ADR-005: Deterministic versioned review policy | Retained as architecture/design rule, not reissued as one of the 12 ADRs |
| ADR-006: POST SSE + validated JSON | Retained as request/streaming design rule, not reissued as one of the 12 ADRs |
| ADR-007: Railway Hobby Singapore; no database in M1 | Superseded by [ADR-0012](0012-railway-deployment.md) (hosting/DNS) and [ADR-0008](0008-neon-and-drizzle.md) (database) |
| ADR-008: M3 sync append-only event log | Deferred; future full-sync proposal, not M1 work |
| ADR-009: No object storage until media; Railway Buckets | Superseded by [ADR-0011](0011-cloudflare-r2.md) and [ADR-0010](0010-automatic-cloud-backup.md) |
| ADR-010: Background jobs start at M2/M3 on Postgres; Go optional | Deferred; no worker in M1; guidance retained |
| ADR-011: Voice uses provider-direct WebRTC with ephemeral tokens | Deferred to M2 design guidance; not an M1 ADR |
| ADR-012: Server-held managed AI key with task limits; routing/BYOK later | Reissued as [ADR-0006](0006-openai-compatible-providers.md) |

## Open items across the ADRs

Exact AI provider/base URL/model and budgets, backup encryption key management/recovery and retention/restore semantics, Neon/Railway/R2 plans/regions/limits, personal allowlist identities/recovery, full-sync timing/protocol/privacy, worker/Go/voice triggers, and confirmation of recommended engineering defaults remain open. See the current open decisions in [ARCHITECTURE.md](../engineering/ARCHITECTURE.md#open-decisions-current).
