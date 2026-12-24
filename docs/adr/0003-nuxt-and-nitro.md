# ADR-0003: Nuxt and Nitro

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 application framework and server runtime; documentation only  
**Related:** [ADR-0001](0001-modular-monolith.md), [ADR-0002](0002-turborepo-and-pnpm.md), [ADR-0004](0004-reka-ui-and-tailwind.md), [ADR-0006](0006-openai-compatible-providers.md), [ADR-0007](0007-better-auth-and-oauth.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** Reissues the Nuxt/Nitro portion of earlier proposed ADR-002; supersedes its no-database/stateless assumptions through [ADR-0007](0007-better-auth-and-oauth.md) and [ADR-0008](0008-neon-and-drizzle.md).

## Context

Lingora Milestone 1 needs an installable, offline-capable text PWA, a same-origin server for auth, AI calls, and backup operations, and streaming tutor prose. The UI and API are tightly coupled around an authenticated single owner, and the project benefits from one codebase and one deployment. Personal content must not leak into server-rendered HTML or service-worker navigation caches. Nuxt 4, Vue 3, TypeScript, and Nitro are the approved application stack; UI primitives and styling are covered separately by [ADR-0004](0004-reka-ui-and-tailwind.md).

## Decision

Use **Nuxt 4 + Vue 3 + TypeScript with Nitro** as the application and server runtime:

- Build the PWA frontend and same-origin Nitro server routes in one deployable under `apps/web`.
- Keep the personalized app shell client-rendered (`ssr: false` or client-only personalized routes) so local learning data is not server-rendered; Nitro routes still handle API/auth/backup endpoints.
- Use Nitro handlers for `/api/auth/*`, `/api/ai/*`, `/api/backup/*`, and `/api/health`; stream only conversational tutor text over `POST` + Server-Sent Events using a `ReadableStream`.
- Use validated non-streaming JSON for explanations, scenarios, hints, judgments, and other structured tasks.
- Keep framework-specific code at the app edge; domain logic stays in `packages/core`, AI orchestration in `packages/ai`, and server persistence in `packages/db`.
- Configure the PWA manifest with `display: "standalone"` and cache only the static app shell/static assets; never cache `/api/*`, auth responses, AI streams, backup payloads, or private article content.
- Pin Node 22 LTS or newer as the working baseline and verify Nuxt/Mastra/Node compatibility when implementation starts.

`@vite-pwa/nuxt` is a candidate PWA module to confirm at implementation; `@nuxtjs/pwa` targets Nuxt 2 and should not be used. Nuxt i18n, Pinia, VueUse, and other tooling are recommended defaults, not decisions of this ADR.

## Alternatives considered

- **Vue SPA + separate API server (Express/Hono/Go):** separates frontend and backend but adds a second service, CORS/cookie configuration, and duplicated deployment/auth boundaries.
- **Next.js/React or SvelteKit:** viable alternatives with strong ecosystems, but the approved stack is Nuxt/Vue/TypeScript and the existing prototype/design context is Vue-oriented.
- **Static PWA plus serverless edge functions:** complicates Node/Mastra compatibility, long-lived SSE, and a single runtime story on Railway.
- **Nuxt 4 + Nitro (chosen):** one codebase/deployable with same-origin cookies, SSE support, and a clean Node hosting path.

## Rationale

Nuxt 4/Nitro keeps UI, routes, auth handler, and AI/backup gateway in one process and one origin, matching the modular monolith and Railway deployment. Nitro's `ReadableStream` support is sufficient for tutor SSE without WebSockets. Client rendering of personalized routes protects local data from server-rendered HTML and service-worker caching. Keeping the framework at the edges protects the pure domain core and eases testing.

## Consequences

- UI build and API runtime are coupled in one process/version; an app-wide deploy updates both.
- Server routes run on Node and must be tested for streaming, timeouts, abort propagation, and proxy compatibility.
- The service worker must be configured carefully to avoid caching private responses or blocking updates mid-draft.
- Framework upgrades require checking Nuxt/Nitro, PWA module, Vue, and Mastra compatibility.
- The PWA origin must remain stable (custom domain via Cloudflare DNS) so installed app identity, cookies, and OAuth callbacks stay consistent.

## Open items

- Confirm exact Nuxt 4 minor version, Node runtime baseline, and PWA module/version.
- Confirm rendering mode details for each route (global `ssr: false` vs client-only personalized routes).
- Confirm PWA update/install UI and offline copy in the design phase.
