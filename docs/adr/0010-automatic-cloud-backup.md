# ADR-0010: Automatic cloud backup

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 encrypted snapshot backup and manual export/restore; documentation only  
**Related:** [ADR-0008](0008-neon-and-drizzle.md), [ADR-0009](0009-local-first-storage.md), [ADR-0011](0011-cloudflare-r2.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** New decision; resolves the earlier open question about starting cloud backup in M1 vs waiting for M3. Full sync remains deferred.

## Context

Dexie.js/IndexedDB is the local learning-data system of record, but browser storage can be evicted or cleared and a device can be lost. Manual JSON export depends on the learner remembering to export. Full multi-device sync adds merge/conflict complexity and is deferred. Milestone 1 needs an automatic recovery path that protects learning data without making the server the source of truth or exposing plaintext learning content.

## Decision

Provide **automatic encrypted versioned snapshots to private Cloudflare R2, plus manual JSON export/restore** in Milestone 1:

- Build versioned snapshots of local learning data (same general data scope/shape as manual JSON export) with schema/app version, snapshot version/timestamp, and device metadata.
- Encrypt snapshot payloads before storage; snapshots live in private Cloudflare R2 ([ADR-0011](0011-cloudflare-r2.md)). R2 must not hold plaintext learner content.
- Store only snapshot metadata in Neon PostgreSQL (user/device, version/timestamp, object key, size/hash, encryption metadata, schema/app version, status). Never store snapshot content in Postgres.
- Automate snapshot creation/upload while the app is active and online after local changes, with visible backup status/manual “Back up now” and local pending retry when offline. Do not assume reliable background timers/Background Sync, especially on iOS PWAs.
- Authenticate snapshot metadata/transfer routes through Better Auth + the personal allowlist. Upload/download goes through Nitro or short-lived scoped presigned URLs; keep R2 credentials server-side.
- Keep manual JSON export/restore available as a vendor-independent fallback and recovery drill not dependent on the server or network.
- Restore lists snapshot metadata, decrypts/validates a chosen version, and applies it to local Dexie storage only after explicit confirmation. Failure leaves existing local data intact. Restore is a recovery operation, not merge/full sync.
- Deleting backup data/account removes R2 objects and Neon metadata with confirmation/export; cleanup timing and retention follow the retention decision.

**Explicitly open:** encryption key management and recovery flow, retention/versioning policy, snapshot cadence and size limits, whether restore replaces or merges local data, R2 lifecycle/budget, backup failure alerts, and whether a later worker handles retention cleanup. These must be designed and tested before relying on backup as the only safety net.

## Alternatives considered

- **Manual JSON export only (old M1 proposal):** simple/offline but depends on user discipline and fails if device is lost before export.
- **Full cloud sync in M1:** supports multi-device continuity but introduces conflict resolution, server data copy, and privacy mode decisions too early.
- **Server-readable unencrypted backup in Postgres/R2:** simpler for server search/reports but violates the approved encrypted/private backup direction and increases content exposure.
- **Backup to Railway Buckets:** would keep object storage with the app host, but Cloudflare R2 is approved for private storage and aligns with Cloudflare DNS.
- **Automatic encrypted versioned R2 snapshots + manual JSON export/restore (chosen):** protects against device loss with manageable complexity while keeping full sync separate.

## Rationale

Versioned encrypted snapshots give a safety net against PWA eviction/device loss without full sync semantics. Keeping metadata in Neon and encrypted objects in R2 separates concerns and preserves local ownership. Automatic snapshots reduce reliance on manual export, while manual JSON export remains a simple fallback if server-stored data is unavailable.

## Consequences

- Encryption key recovery is a critical design gap: if keys are lost, snapshots are unrecoverable. The recovery flow must be settled and tested.
- Additional R2 storage/operations and Neon metadata/usage costs; retention/version pruning must prevent unbounded growth.
- Backup upload requires network/auth; offline changes must queue pending state and not block local work.
- Restore semantics must be explicit and safe; do not present backup as full sync or merge.
- Privacy disclosure must distinguish local data, encrypted backup, future full sync, and remote AI.
- Tests needed: snapshot create/upload, metadata write, failure/retry, restore round trip, wrong/missing key behavior, deletion cascade, restore drill.

## Open items

- Design key management and recovery (client-held vs managed, passphrase recovery, re-encryption/key rotation).
- Decide retention/versioning cadence, snapshot frequency/debounce, max snapshot size, and deletion timing.
- Decide restore behavior (replace vs merge) and conflict handling if local data changed after snapshot.
- Confirm R2 bucket/lifecycle/budget and backup alerting.
