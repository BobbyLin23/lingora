# ADR-0006: OpenAI-compatible providers

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 AI provider interface and secret handling; documentation only  
**Related:** [ADR-0005](0005-mastra-ai-orchestration.md), [ADR-0008](0008-neon-and-drizzle.md), [ADR-0009](0009-local-first-storage.md), [ADR-0012](0012-railway-deployment.md)  
**Reconciles:** Reissues earlier proposed ADR-012; the old “one managed provider key/routing later” decision becomes a configurable OpenAI-compatible API with server-side secrets. Task routing, BYOK, and local models remain later.

## Context

Lingora Milestone 1 needs one working text AI configuration for explanations, scenarios, hints, judgments, feedback, and discussion. The exact provider and model were not approved, and locking the app to one vendor SDK would make later gateways, direct providers, or local models harder to adopt. Secrets must never reach the browser or logs. The product expects minimal excerpts and per-request consent/disclosure, with usage metadata recorded without content.

## Decision

Use a **configurable OpenAI-compatible API** configured server-side:

- Configure base URL, model identifier, and API key through server-side deployment settings (for example `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` placeholders). The exact provider, base URL, model, and budget remain **open** and must be recorded before implementation.
- Route AI task calls through `packages/ai`/Mastra using the OpenAI-compatible endpoint contract; do not expose provider SDKs or credentials to the client. Never prefix secrets with `NUXT_PUBLIC_*` or include them in client bundles, errors, URLs, or logs.
- Accept provider base URLs only from server-side operator configuration, never arbitrary browser-supplied URLs. This avoids SSRF and data-exfiltration via a learner-configurable endpoint.
- Keep task-level input/output schemas, prompt versions, timeouts, max output tokens, body-size limits, and request IDs. Use one capable text model for Milestone 1; add model complexity only if measured.
- Record usage metadata (task, provider, model, token counts, cost estimate, request id, timestamp) locally and in the Neon usage ledger; never store prompts or responses server-side by default.
- Require explicit disclosure/consent before the first remote AI request and before switching provider/model; document retention based on provider terms. Do not claim local storage makes remote requests private.
- Set a hard provider/gateway monthly budget and alert thresholds once the provider is chosen; exact budget amounts remain open.

Later (not Milestone 1): server-side task-routing table with fallbacks, multiple providers/gateways, per-user encrypted BYOK vault or pass-through keys, local models via an operator allowlist, and switching between local/remote with fresh permission.

## Alternatives considered

- **Hard-code one vendor SDK/key:** simplest for a single provider but increases lock-in and migration cost; an OpenAI-compatible endpoint keeps the task interface stable across providers/gateways.
- **BYOK-first/multi-provider from Milestone 1:** adds UI, key storage, validation, and support complexity before the product loop is validated.
- **Local model first:** avoids remote provider cost/privacy concerns but adds hardware/runtime and quality risk to Milestone 1.
- **Arbitrary user-supplied API URLs in the browser:** dangerous SSRF/exfiltration surface and secret exposure; rejected.
- **Configurable OpenAI-compatible API with server-side secrets (chosen):** one simple integration path with flexibility to change provider/model later.

## Rationale

Most current text providers and gateways expose an OpenAI-compatible chat API. Configuring it server-side lets Lingora change provider/model without changing task contracts or shipping new client code, while keeping secrets off the device. One configured model at a time keeps quality/cost evaluation simple in Milestone 1; routing/fallbacks can be added behind the same interface later.

## Consequences

- Compatibility is not identical across all OpenAI-compatible endpoints; contract tests and prompt evals must verify structured outputs, streaming, and error behavior.
- The provider/model/base URL and budgets are open deployment decisions; documentation must not imply a specific vendor was chosen.
- Operators must configure and rotate the provider key, set spend caps, and monitor usage; no client-side BYOK exists in Milestone 1.
- Usage metadata is stored in Neon; content remains out of server logs/DB by default.
- Future routing/BYOK/local models need separate design and privacy/consent behavior.

## Open items

- Choose exact provider, base URL, model, request timeouts/token limits, and monthly/task budgets.
- Confirm structured-output/streaming compatibility and fallback/error mapping.
- Decide whether/how to support gateways or local models later and their allowlist/consent model.
