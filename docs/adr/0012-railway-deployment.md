# ADR-0012: Railway deployment

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 application hosting and DNS; documentation only  
**Related:** [ADR-0001](0001-modular-monolith.md), [ADR-0003](0003-nuxt-and-nitro.md), [ADR-0006](0006-openai-compatible-providers.md), [ADR-0007](0007-better-auth-and-oauth.md), [ADR-0008](0008-neon-and-drizzle.md), [ADR-0011](0011-cloudflare-r2.md)  
**Reconciles:** Supersedes earlier proposed ADR-007 (Railway Hobby in Singapore with no database in M1). Railway hosting remains; Cloudflare DNS is added; Neon/R2 are external from M1; plan/region/domain details are open.

## Context

The modular monolith is a Nuxt 4/Nitro Node service that needs reliable HTTPS, server-side environment secrets, stable deployment from GitHub, and long-lived HTTP/SSE connections for tutor replies (and later voice signaling). Neon PostgreSQL, Cloudflare R2, and a configured OpenAI-compatible API are external managed services. Cloudflare DNS is approved for the domain, and the PWA origin should stay stable so installed app identity, cookies, and OAuth callbacks remain consistent. The earlier proposal recommended Railway Hobby in Singapore (`asia-southeast1`) as a low-cost starting point.

## Decision

Host the application on **Railway** and manage DNS with **Cloudflare DNS**:

- Deploy the Nuxt/Nitro `web` service from GitHub on merge to main, with server-side environment/secrets for Neon, Better Auth/OAuth, allowlist, AI provider configuration, R2, and backup encryption configuration.
- Use a stable custom domain managed in Cloudflare DNS pointing to Railway, so PWA origin, cookies, and OAuth redirect URLs remain stable. Test whether Cloudflare proxy mode is compatible with SSE/long-lived connections; use DNS-only if proxy buffering/timeouts interfere.
- Start with one always-on production service/environment; run Drizzle Kit migrations once per deploy with a single runner; keep services in a nearby region to reduce latency.
- Use `/api/health` to verify process and Neon connectivity without calling AI providers; ship structured scrubbed logs and usage alerts/hard limits.
- Do not run Railway PostgreSQL, Railway Buckets, a Redis service, a Go service, or a background worker in Milestone 1. External Neon and Cloudflare R2 supply the data plane.
- Later optional workers (M2/M3+) can be private Railway services without public domains; never make them the public auth boundary.
- Treat the earlier **Railway Hobby, Singapore (`asia-southeast1`), one project/domain** recommendation as the starting baseline to confirm, not a finalized detail: plan, region, custom domain, spend limit, and Cloudflare proxy mode remain open decisions.

## Alternatives considered

- **Fly.io / Render / Vercel:** viable Node hosts, but Railway provides a simple always-on container story with straightforward env secrets and deployment; Vercel/edge functions complicate long-lived SSE and Node/Mastra runtime parity.
- **Cloudflare Workers for the app:** aligns with R2/DNS but complicates Node/Nuxt/Mastra runtime compatibility and streaming/voice; Railway hosts the Node service while Cloudflare handles DNS/R2.
- **Self-hosted VPS:** more control but more operational work and security/backup burden for a solo project.
- **Railway + Cloudflare DNS (chosen):** low-ops Node hosting, stable custom domain/DNS, and clear separation from Neon/R2.

## Rationale

Railway fits a single always-on Node container with environment secrets and predictable deployment from GitHub. Cloudflare DNS provides authoritative DNS for the custom domain and aligns with Cloudflare R2. Keeping database and object storage external avoids coupling app hosting to data retention/backup and lets each service use its strengths. The monolith keeps Milestone 1 to one hosted compute service.

## Consequences

- Costs span Railway + Neon + Cloudflare R2/DNS + AI provider; exact plans and budgets must be monitored and limits set. Do not assume earlier pricing remains current.
- SSE/streaming and future WebRTC/signaling must be tested through Railway and any Cloudflare proxy; timeouts/buffering risks must be verified on the deployed domain.
- Custom domain/DNS/OAuth redirect configuration is critical; domain changes break installed PWA origin/session assumptions.
- One service is a single point of failure for server routes; local-first client keeps reading/review usable offline.
- Migrations must not race replicas; deploy process must run migrations safely once.
- No worker/Go service initially; later extraction needs measured need and private-service design.

## Open items

- Confirm Railway plan, region, custom domain/registrar, spend alert/hard limit, and scale configuration.
- Confirm Cloudflare DNS proxy vs DNS-only and test SSE/streaming behavior.
- Confirm deployment/migration workflow, error tracking, and secret rotation/custody.
- Revisit multi-region/replicas only when traffic or public launch requires it.
