# ADR-0007: Better Auth and OAuth

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 owner authentication and sessions; documentation only  
**Related:** [ADR-0001](0001-modular-monolith.md), [ADR-0003](0003-nuxt-and-nitro.md), [ADR-0008](0008-neon-and-drizzle.md), [ADR-0010](0010-automatic-cloud-backup.md)  
**Reconciles:** Supersedes earlier proposed ADR-004 (stateless cookie sessions, one OAuth provider, DB sessions at M3). Milestone 1 now uses DB-backed sessions in Neon with GitHub and Google OAuth and a personal allowlist.

## Context

Lingora needs a single personal owner to authenticate for remote AI and backup operations while local reading/review remains usable offline. Custom auth/password storage is risky and unnecessary. The approved architecture includes Neon PostgreSQL from Milestone 1 and a configurable server process, so database-backed sessions are available immediately. A single OAuth provider could lock the owner out if that provider account is unavailable; GitHub and Google are both available to the designer. The app is single-user personal, not a public multi-tenant service yet.

## Decision

Use **Better Auth with GitHub and Google OAuth, a server-enforced personal allowlist, and database-backed sessions in Neon PostgreSQL**:

- Mount Better Auth at `/api/auth/[...all].ts` inside Nitro using its Nuxt integration.
- Configure **both GitHub and Google OAuth** providers; store users/accounts/sessions/verification in Neon via the Drizzle adapter.
- Use database-backed sessions with `HttpOnly`, `Secure`, `SameSite=Lax` cookies, sensible lifetime, trusted origins, and Better Auth rate limiting backed by the database.
- Enforce a personal allowlist (for example server-side `ALLOWED_EMAILS`; exact accounts open) on every protected request and sign-in path via a `requireOwner` helper. Reject unauthenticated or non-allowlisted identities with 401/403 while keeping local screens usable.
- Keep OAuth client secrets, `BETTER_AUTH_SECRET`, and allowlist values server-side only; never in `NUXT_PUBLIC_*`, client bundles, logs, or responses.
- Account deletion cascades auth records, backup metadata, usage rows, and R2 snapshot objects (and future sync/device/push records) with confirmation and export first.
- Do not build custom password auth, token issuance, or email sending in Milestone 1. Passkeys, magic links/email OTP, and organization/roles arrive later when needed; keep the `/api/auth/*` route/client unchanged.

## Alternatives considered

- **Stateless encrypted-cookie sessions (old proposal):** avoids a database but cannot revoke sessions server-side, and Neon is now approved for Milestone 1 anyway.
- **Single OAuth provider (GitHub or Google only):** simpler configuration but higher lockout risk; the approved decision includes both.
- **Clerk/Auth.js/other hosted auth:** adds a vendor dependency and cost/complexity where Better Auth integrates directly with Nitro/Neon.
- **Custom email/password or magic-link auth:** custom credential handling and email deliverability are unnecessary; passkeys/magic link can be added via Better Auth later.
- **Better Auth + GitHub/Google OAuth + personal allowlist + DB sessions (chosen):** maintained library, two sign-in options, revocable sessions, and clear owner gate.

## Rationale

Better Auth has an official Nuxt/Nitro integration and a PostgreSQL adapter that fits the approved Neon/Drizzle stack. Database sessions support revocation and rate limiting; two OAuth providers plus a server-side allowlist reduce lockout risk while restricting access to the intended owner. Keeping auth inside Nitro preserves the monolith's single auth boundary and avoids exposing local data.

## Consequences

- Neon auth tables and Drizzle migrations are required from Milestone 1; auth availability depends on Neon/network.
- OAuth client setup (redirect URIs, trusted origins, secrets) and allowlist maintenance are operational responsibilities; misconfiguration can lock out the owner.
- Test both allowed and rejected identities on every protected route; allowlist must be checked server-side, not only in UI.
- Database sessions enable future passkeys/orgs; adding them later requires schema/UI work.
- Deleting an account must coordinate Neon rows and R2 object deletion with confirmation.
- Privacy/consent for backup and AI remains separate from sign-in; signing in does not imply consent to send excerpts.

## Open items

- Confirm exact allowlisted email identities, OAuth app ownership, and lockout recovery procedure (including if both GitHub and Google are unavailable).
- Confirm cookie/session lifetime and rate-limit settings.
- Decide when passkeys, magic link, and organizations/roles are needed.
