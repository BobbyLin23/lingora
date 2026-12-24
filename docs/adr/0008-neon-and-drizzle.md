# ADR-0008: Neon and Drizzle

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 server database and migrations; documentation only  
**Related:** [ADR-0001](0001-modular-monolith.md), [ADR-0007](0007-better-auth-and-oauth.md), [ADR-0009](0009-local-first-storage.md), [ADR-0010](0010-automatic-cloud-backup.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** New decision; supersedes the earlier proposal to have no database in Milestone 1 and add Railway PostgreSQL at M3.

## Context

Milestone 1 now needs a server-side store for Better Auth accounts/sessions, backup metadata, and usage records. The latter are small structured tables that need reliable migrations, queries, and future multi-device sync growth. Local learning data remains in Dexie.js/IndexedDB; the server database must not become a copy of sources, attempts, prompts, or responses. The architecture also adds Neon PostgreSQL with Drizzle ORM and Drizzle Kit as the approved server database; Railway hosts the app and Cloudflare provides R2/DNS, so a separate managed Postgres vendor is accepted.

## Decision

Use **Neon PostgreSQL from Milestone 1** with **Drizzle ORM and Drizzle Kit**:

- Define schema and repositories in `packages/db` using Drizzle ORM; manage migrations with Drizzle Kit and run them once per deploy as an idempotent pre-start/release step.
- Store only server metadata:
  - Better Auth tables (`user`, `session`, `account`, `verification`; later `passkey`).
  - Backup metadata (`backup_snapshots` or equivalent) with user/device, version/timestamp, R2 object key, size/hash, encryption metadata, schema/app version, and status.
  - Usage metadata (`usage_events` or equivalent) with request id, task, provider, model, token counts, cost estimate, timestamp, and user id — no prompt/response/content text.
- Do **not** store learner sources, attempts, judgments, drafts, prompts, responses, or snapshot content in Neon. Those stay local in Dexie.js/IndexedDB and encrypted snapshots in R2.
- Use server-side connection configuration/secrets and least-privilege credentials; keep `packages/db` server-only and isolated behind repositories.
- Defer full-sync tables (`devices`, `sync_events`, sync snapshots, push subscriptions, media metadata, jobs) until their milestones/approval. The database is already present, so those can extend the same schema later.
- Verify Neon plan, region, pooling/branching strategy, backup/PITR retention, and cost limits before setup; test migrations/restore drills.

## Alternatives considered

- **No server database in Milestone 1 / stateless auth:** rejected because approved M1 includes Neon for DB-backed auth, backup metadata, and usage.
- **Railway PostgreSQL:** keeps one vendor alongside Railway app hosting, but Neon was chosen for its managed Postgres features (branching/serverless options) and separation from app hosting; Railway remains for compute.
- **SQLite or a file-backed database:** simpler locally but weaker for managed backups, concurrent server access, and future multi-user/sync growth.
- **Prisma or raw SQL:** Drizzle provides TypeScript-native schema/query/migration tooling with Drizzle Kit and pairs well with Better Auth's PostgreSQL adapter.
- **Neon + Drizzle ORM/Kit (chosen):** managed Postgres from M1 with typed schema/migrations and a clear future sync path.

## Rationale

Neon gives a managed PostgreSQL database without self-hosting while supporting the auth/backup-metadata/usage needs immediately. Drizzle ORM and Drizzle Kit keep schema and migrations explicit in TypeScript, matching the modular monolith and `packages/db` boundary. Keeping learning content out of the database preserves the local-first system of record and privacy boundary while enabling server features.

## Consequences

- Adds Neon as a vendor alongside Railway and Cloudflare; connection pooling, region/latency, backups, and pricing must be managed.
- Drizzle migrations become a deployment concern; run once with a single runner and verify rollback/restore.
- Auth and backup metadata depend on Neon availability; local reading/review/export remains available offline.
- Every query/repository must scope by authenticated user; account deletion must cascade/cleanup auth, backup metadata, usage, and R2 objects.
- Schema should stay small and avoid content; adding sync/media tables requires approval and retention/deletion design.

## Open items

- Confirm Neon plan, region, pooling/branching approach, backup/PITR retention, and budget.
- Finalize table/column names and relationships before issuing migrations.
- Define retention/cleanup for usage events and backup metadata, including deletion timing.
