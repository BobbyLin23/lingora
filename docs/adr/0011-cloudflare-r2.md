# ADR-0011: Cloudflare R2

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 private object storage for encrypted snapshots; later media storage; documentation only  
**Related:** [ADR-0008](0008-neon-and-drizzle.md), [ADR-0009](0009-local-first-storage.md), [ADR-0010](0010-automatic-cloud-backup.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** Supersedes earlier proposed ADR-009 (“No object storage until media; then private Railway Buckets”). R2 is now used from Milestone 1 for encrypted backup snapshots; media remains later.

## Context

Automatic encrypted versioned snapshots need private object storage that is separate from the relational metadata in Neon and from the Railway app runtime. Storing snapshot blobs in Postgres is a poor fit, and Railway Buckets were the earlier proposal only when media arrived. Cloudflare is already chosen for DNS; R2 provides S3-compatible private object storage and can host later opt-in media/recordings under separate prefixes. Pricing, lifecycle, retention, and budget details remain to confirm.

## Decision

Use **private Cloudflare R2** as the object store:

- Create a private R2 bucket for Milestone 1 encrypted backup snapshots; keep bucket access private with no public objects or public URLs.
- Keep R2 credentials server-side only; Nitro authenticates the owner and either proxies transfer or issues short-lived scoped presigned URLs. Browser code never receives long-lived R2 keys.
- Store snapshot metadata in Neon (`backup_snapshots` or equivalent) and encrypted snapshot objects in R2 with immutable/versioned keys. Exact key layout, bucket count, and upload path (proxy vs direct presigned) remain open.
- Later, when media imports/voice recordings arrive, store blobs in private R2 prefixes (for example `u/{userId}/{kind}/{sha256}.{ext}` or equivalent), keep metadata in Neon, enforce per-object retention/consent, and keep S3-compatible access behind one storage module.
- Separate snapshot prefixes/retention from media prefixes so backup lifecycle and media deletion do not interfere.
- Verify current R2 pricing, lifecycle rules, and budget before rollout; do not assume pricing in code/docs without re-checking.

## Alternatives considered

- **Railway Buckets:** keeps object storage with the app host, but R2 is approved and Cloudflare DNS is already used; vendor separation also keeps app compute and storage lifecycles distinct.
- **Store blobs in PostgreSQL/Neon:** avoids a second vendor but bloats the metadata database, complicates backup/restore, and is a poor fit for large/versioned snapshots/media.
- **AWS S3/GCS/other S3-compatible storage:** capable but adds another vendor without a current advantage over R2; access can be kept behind an S3-compatible module if changed later.
- **Local-only storage / no cloud snapshots:** no object storage vendor but fails the approved automatic encrypted backup requirement.
- **Private Cloudflare R2 (chosen):** approved private object storage for encrypted snapshots and later media.

## Rationale

R2 provides private S3-compatible storage while aligning with the approved Cloudflare DNS choice. Separating encrypted blobs (R2) from metadata (Neon) and local learning data (Dexie) keeps responsibilities clear. One storage module lets the app add media later without changing backup semantics or exposing public objects.

## Consequences

- Adds Cloudflare R2 credentials/lifecycle/budget management and another external dependency alongside Neon and Railway.
- Snapshot upload/download requires careful auth/CORS/presigned URL design and private-bucket verification.
- Deletion must remove both Neon metadata and R2 objects; retention/lifecycle rules must match the backup policy.
- Encryption/key recovery remains governed by [ADR-0010](0010-automatic-cloud-backup.md); R2 privacy alone does not replace snapshot encryption.
- Later media storage requires explicit consent, retention, and deletion design; no public bucket.

## Open items

- Confirm R2 bucket naming/layout, upload path (Nitro proxy vs presigned), CORS, and lifecycle rules.
- Confirm current R2 pricing and storage/egress budget.
- Decide media prefixes/retention when media/voice milestones begin.
