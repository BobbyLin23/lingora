# ADR-0009: Local-first storage

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 learning-data ownership and client persistence; documentation only  
**Related:** [ADR-0008](0008-neon-and-drizzle.md), [ADR-0010](0010-automatic-cloud-backup.md), [ADR-0011](0011-cloudflare-r2.md), [Learning Engine](../engineering/LEARNING_ENGINE.md)  
**Reconciles:** Reissues and expands earlier proposed ADR-001 (“Device owns learning state in the MVP”). The device remains the local learning-data system of record; automatic encrypted backup is added by [ADR-0010](0010-automatic-cloud-backup.md).

## Context

Lingora's learning loop depends on offline reading, local deterministic scheduling, fast drafts, and privacy minimization. Bobby uses the app personally on one device; full multi-device synchronization is deferred. Browser storage is not absolutely durable: iOS/Safari tabs can be evicted, users can clear site data, and an installed web app has separate storage semantics. Milestone 1 therefore needs local ownership plus a credible recovery path, without turning the learner's complete history into a server-side dataset.

## Decision

Use **Dexie.js on IndexedDB as the local learning-data system of record**:

- Store local learning data in Dexie.js/IndexedDB with a versioned schema and migrations: sources, expressions, conversations, messages, scenarios, attempts, judgments, decisions, review projections, XP, settings, and drafts.
- Keep the deterministic domain core (`packages/core`) pure and local: schemas, clock abstraction, review policy, outcome mapping, XP, and derived review projections. Derived schedules remain recomputable from immutable events and `policyVersion`.
- Do not store learner sources, attempts, prompts, or responses in Neon PostgreSQL; Neon holds accounts/sessions, backup metadata, and usage only.
- Require install-first onboarding where practical, request persistent storage with `navigator.storage.persist()`, and show storage health subtly in settings.
- Provide **manual versioned JSON export/restore** as a vendor-independent backup/restore path.
- Rely on **automatic encrypted versioned snapshots in private Cloudflare R2** ([ADR-0010](0010-automatic-cloud-backup.md)) for backup continuity. Backup is not full sync; full multi-device sync remains later and requires its own decision/design.
- Keep the app fully usable for reading, reviewing, and inspecting local history when offline or when remote AI/backup requests fail; failed AI requests preserve drafts and change no due date/XP.
- Defer large binaries (audio/video/PDF/EPUB) to OPFS or object storage fetched on demand when media milestones arrive; keep only metadata/small excerpts in IndexedDB then.

## Alternatives considered

- **Server-first PostgreSQL learner history:** easier multi-device/search but conflicts with offline-first ownership and privacy minimization; also requires a database/content store in M1 where only metadata is needed.
- **localStorage only:** synchronous, tiny, and unsuitable for structured learning records or versioned migrations.
- **SQLite WASM/OPFS:** capable but adds WASM/runtime complexity and cross-browser persistence quirks compared with IndexedDB/Dexie for Milestone 1.
- **Cloud sync from Milestone 1:** solves continuity but adds conflict merge/protocol complexity before the learning loop is validated; backup snapshots provide a simpler recovery path first.
- **Dexie.js/IndexedDB local-first + JSON export + encrypted backup (chosen):** offline, fast, private, and recoverable while keeping full sync deferred.

## Rationale

Dexie gives a typed, versioned IndexedDB wrapper while preserving browser-native offline storage. Keeping the deterministic engine and learning data local matches the approved product rule that the model proposes and local rules decide. Export/restore plus encrypted snapshots address device-loss risk without introducing full sync or server-readable learning content in Milestone 1.

## Consequences

- The device remains single point of failure between backups; users must understand local-only vs backup/sync/remote AI.
- IndexedDB schema migrations and Dexie upgrade paths must be carefully tested; older client versions need safe behavior.
- Browser eviction/user clearing can still lose data; backups must be verified with restore drills, and encryption key recovery must be designed.
- iOS installed PWA storage has separate container semantics; onboarding must explain installation, and restore must handle an empty new device.
- Server search/reports across full history are limited until full sync later.
- No server content means AI requests must be assembled on the client from bounded excerpts; this is intentional for privacy.

## Open items

- Confirm Dexie version and migration/export format details.
- Confirm backup/sync distinction copy in Settings and onboarding.
- Decide when full sync (and its privacy mode) becomes worth the complexity.
