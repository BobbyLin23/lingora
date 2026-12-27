# Lingora

Lingora turns material Bobby already reads into English he can use without prompting. The first milestone is a personal, text-first PWA: read a source, save an expression with its sentence and intended sense, discuss it, then use it in writing for a new situation with the target hidden.

This repository contains product, research, design, and engineering documentation, the static design-system showcase page, and the Milestone 1 application workspace under `apps/web`.

## Application workspace

The single deployable app lives in `apps/web` (Nuxt 4 + Vue 3 + TypeScript with Nitro). The repository uses pnpm workspaces and Turborepo. Feature work, cloud provisioning, and CI are tracked separately.

Deployment runs from `main` only after CI passes on that exact commit, and the runbook for stable-URL verification, secrets, migrations, and rollback is [docs/engineering/DEPLOYMENT.md](docs/engineering/DEPLOYMENT.md). The app is deployed at `https://lingora.bobbylin.top`; the confirmed hosting baseline and remaining enablement steps are tracked in the runbook.

### Prerequisites

- Node `26.15.1` (`.nvmrc`; enforced by `engines` and `engine-strict=true`)
- pnpm `12.30.1` (pinned by `packageManager`; install with `npm install -g pnpm@12.30.1` if needed)

### Commands

Run from the repository root:

| Command | What it does |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install the locked workspace dependencies |
| `pnpm dev` | Start the Nuxt development server at `http://localhost:3000` |
| `pnpm format:check` | Check formatting with Oxfmt (`pnpm format` rewrites files) |
| `pnpm lint` | Lint the workspace with Oxlint |
| `pnpm typecheck` | Run strict TypeScript checks across the workspace |
| `pnpm test` | Run the deployment script tests and Vitest unit tests |
| `pnpm test:scripts` | Run the deployment script tests only |
| `pnpm build` | Build the production Nitro server into `apps/web/.output` |
| `pnpm check:client-bundle` | Scan the built client bundle for server-only environment values |
| `pnpm test:e2e` | Run Playwright browser tests against the built server |
| `pnpm check` | Run format, lint, typecheck, unit test, build, client-bundle secret scan, and Playwright checks in order |
| `pnpm start` | Start the built server with `node apps/web/.output/server/index.mjs` (uses `PORT`, default `3000`) |

GitHub Actions runs the same Oxfmt format, Oxlint lint, typecheck, Vitest, build, and Playwright smoke checks on pull requests and pushes to `main` without deploy secrets.

### Smoke test

With the development or production server running on port 3000:

```bash
curl -fsS http://localhost:3000/ >/dev/null
curl -fsS http://localhost:3000/api/health
```

The home route returns the client-rendered Nuxt shell, and `/api/health` returns `{"status":"ok"}` from Nitro. The Playwright smoke test checks the same routes automatically; run `pnpm build` before `pnpm test:e2e` so the configured web server has a production build to start.

## Documentation

The status column distinguishes approved documents and adopted decisions from proposals and research findings. Documents that mix statuses call out the distinction in their own headers.

| Document | Status | Contents |
| --- | --- | --- |
| [Product requirements (PRD v1.0)](docs/product/PRD.md) | Approved v1.0 after drafting; embedded release-sequence and acceptance-test proposals remain proposals | User problem, first release test, seven-area workspace, milestones, progress measures, local and remote controls |
| [Competitive analysis](docs/research/COMPETITIVE_ANALYSIS.md) | Research report; recommendations and proposed scoring rules are proposals | Adjacent products, UX patterns, MVP loop, baseline measure, decision rule |
| [Learning methodology](docs/research/LEARNING_METHODOLOGY.md) | Research report; proposed engine rules and intervals are proposals, not research-derived | Evidence review, proposed scheduling rules, measurement, pilot tests |
| [Research synthesis](docs/research/RESEARCH_SYNTHESIS.md) | Research and design synthesis; prototype hypothesis, not approved | Return-visit test, three prototype screens, measurement |
| [Design system v1.0](docs/design/DESIGN.md) | v1.0, approved for Milestone 1 implementation; §9 open decisions remain open | Tokens, typography, components and states, responsive layout, accessibility, architecture implementation note |
| [Information architecture and flows](docs/design/INFORMATION_ARCHITECTURE.md) | Design proposal for review | Seven areas, review flow, workspace direction, next test |
| [Learning engine and AI tutor specification](docs/engineering/LEARNING_ENGINE.md) | Design specification for review; decisions D1–D13 adopted 24 December 2026; architecture-reconciled 24 December 2026 | Ownership, learner profile, knowledge, memory, practice, assessment, privacy, pilot defaults, test cases |
| [Technical architecture](docs/engineering/ARCHITECTURE.md) | Milestone 1 architecture approved 24 December 2026 — design only; recommended engineering defaults marked; open items listed | Approved M1 stack, system diagram, data/backup architecture, AI contracts, auth, privacy, deployment, costs, open decisions |
| [Deployment runbook](docs/engineering/DEPLOYMENT.md) | CNS-1159 deployment runbook; hosting baseline confirmed and provisioned 25 December 2026; workflow enablement steps listed | Gated main deployment pipeline, stable URL `https://lingora.bobbylin.top`, access, secrets, verification, migrations, rollback, alerts |
| [Architecture decision records](docs/adr/README.md) | 12 accepted ADRs, 24 December 2026; earlier numbering retired | Modular monolith, Turborepo/pnpm, Nuxt/Nitro, Reka UI/Tailwind, Mastra, OpenAI-compatible providers, Better Auth/OAuth, Neon/Drizzle, local-first storage, cloud backup, Cloudflare R2, Railway deployment |
| [Technical architecture proposal archive](docs/engineering/ARCHITECTURE-2026-12-24-proposal.md) | Historical — superseded 24 December 2026; preserved for reference only | Original proposal, tables, citations, old ADR-001–ADR-012 wording |

## Current prototype and source artifacts

- [Lingora Amp redesign prototype](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1) — current interactive prototype (Amp artifact `b50a284c-3b5b-4905-98ca-81cd4aeb27e4`).
- [Lingora IA and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1) — source artifact for the information architecture and flows document.
- [Lingora research synthesis](https://ampcode.com/artifacts/lingora-research-synthesis-0f43d07b-fda2-4ba9-9c18-8e5beed7b928?version=1) — source artifact for the research synthesis document.
- [Lingora Design System v1.0 interactive showcase](design-system/index.html) — self-contained showcase source in this repository; also published as an [Amp pages artifact](https://ampcode.com/artifacts/lingora-design-system-v1-0-interactive-showcase-46418d78-7fe6-4687-8939-33ca301d8c19?version=1) (Amp access required; Amp artifact `46418d78-7fe6-4687-8939-33ca301d8c19`).

## Working with these docs

Each document keeps its original source link and citations. See [AGENTS.md](AGENTS.md) for the repository's documentation rules and verification checks. Do not commit credentials, API keys, or sensitive personal information.
