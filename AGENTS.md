# AGENTS.md

This repository holds Lingora's product, research, design, and engineering documentation plus the Nuxt 4 application workspace under `apps/web`. The Markdown files under `docs/` are the source of truth; [README.md](README.md) is the index.

## Source map

- Product: [docs/product/PRD.md](docs/product/PRD.md) (approved v1.0; embedded release-sequence and acceptance proposals remain proposals).
- Research: [docs/research/COMPETITIVE_ANALYSIS.md](docs/research/COMPETITIVE_ANALYSIS.md), [docs/research/LEARNING_METHODOLOGY.md](docs/research/LEARNING_METHODOLOGY.md), and [docs/research/RESEARCH_SYNTHESIS.md](docs/research/RESEARCH_SYNTHESIS.md). Treat recommendations and proposed scoring rules as proposals, not approved decisions.
- Design: [docs/design/DESIGN.md](docs/design/DESIGN.md) (v1.0 approved for Milestone 1 implementation), its static showcase source [design-system/index.html](design-system/index.html), and [docs/design/INFORMATION_ARCHITECTURE.md](docs/design/INFORMATION_ARCHITECTURE.md) (proposal for review).
- Engineering: [docs/engineering/LEARNING_ENGINE.md](docs/engineering/LEARNING_ENGINE.md) (design specification for review; decisions D1–D13 adopted 24 December 2026; architecture-reconciled 24 December 2026), [docs/engineering/ARCHITECTURE.md](docs/engineering/ARCHITECTURE.md) (Milestone 1 architecture approved 24 December 2026; design only; recommended engineering defaults and open items marked), [docs/engineering/DEPLOYMENT.md](docs/engineering/DEPLOYMENT.md) (CNS-1159 deployment runbook; hosting baseline confirmed 25 December 2026; live at `https://lingora.bobbylin.top`), and [docs/adr/README.md](docs/adr/README.md) (12 accepted ADRs; old proposed ADR-001–ADR-012 numbering retired). Historical proposal: [docs/engineering/ARCHITECTURE-2026-12-24-proposal.md](docs/engineering/ARCHITECTURE-2026-12-24-proposal.md) (superseded; reference only).
- Current prototype: [Lingora Amp redesign](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1).
- Application workspace: [apps/web](apps/web) (Nuxt 4 + Nitro single deployable; commands in [README.md](README.md#application-workspace)).

## Editing rules

- Preserve full document content, tables, and citations when editing or moving docs. Add a status note instead of deleting historical wording or superseded proposals.
- Keep approved decisions (including accepted ADRs), adopted decision IDs (D1–D13), open decisions, recommendations, and proposals visibly separate. Do not describe a research finding, a recommended engineering default, or the historical architecture proposal as approved.
- Keep each document's original Notion or Amp source URL in its header. Use relative Markdown links for files in this repository and verify they resolve after any move.
- Update [README.md](README.md) and this source map when adding, moving, or renaming a document.
- This repository contains documentation, the static design-system showcase page (`design-system/index.html`), and the Nuxt 4 application workspace under `apps/web`. Follow the approved architecture and ADRs for application changes; do not add application code for documentation-only tasks.
- Do not commit credentials, API keys, tokens, private contact details, or other sensitive personal information. Use placeholders in examples.

## Verification

- Before pushing, check that every relative link resolves and that changed documents still match their sources' full content and citations. For workspace changes, run `pnpm typecheck` and `pnpm build`.
- Review changed files for secrets and personal data. Docs legitimately use words such as "secret" and "token" in architecture examples, so check for actual values rather than keywords.
