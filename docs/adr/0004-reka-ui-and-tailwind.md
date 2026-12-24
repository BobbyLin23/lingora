# ADR-0004: Reka UI and Tailwind CSS v4

**Status:** Accepted — 24 December 2026 (Milestone 1)  
**Scope:** Milestone 1 frontend UI primitives and styling; documentation only  
**Related:** [ADR-0003](0003-nuxt-and-nitro.md), [Design System v1.0](../design/DESIGN.md), [Information architecture](../design/INFORMATION_ARCHITECTURE.md)  
**Reconciles:** New decision; no earlier proposed ADR covered UI implementation.

## Context

Lingora Design System v1.0 is approved for Milestone 1 implementation. It specifies light/dark tokens, typography, 4px spacing, accessible components and states, responsive layouts, keyboard behavior, and WCAG 2.2 AA requirements. A palette guardrail forbids violet, purple, and magenta hues across all layers. The app needs accessible Vue 3 primitives (dialogs, menus, tooltips, sheets, controls) without adopting a heavy opinionated component suite that fights the custom design tokens and compact workspace density.

## Decision

Implement the approved design system with **Reka UI** for accessible headless Vue 3 primitives and **Tailwind CSS v4** for styling and token integration:

- Use Reka UI primitives as the accessibility foundation for complex interactive components (dialog/sheet, menu, tooltip, switch/segmented control, popover, etc.), wrapped in Lingora components that apply the design-system specs.
- Use Tailwind CSS v4 for utility styling, theme variables/tokens, responsive layouts, and state variants; map design tokens to the approved CSS variables and keep light/dark themes first-class.
- Preserve the **no purple** guardrail: no violet, purple, or magenta hue in any layer, including charts, selection, focus, avatars, illustrations, and errors; keep chromatic values in the approved green/teal/blue/amber/red bands. Verify computed colors in both themes.
- Meet Design System v1.0 requirements: 12px minimum meta text, 44px coarse-pointer targets, visible focus, reduced motion, forced-colors handling, keyboard/focus restoration, and hidden-source recall DOM rules.
- Do not let Reka/Tailwind decisions alter product rules such as XP once, valid-paraphrase neutrality, or remote-AI disclosure.

Lucide Vue icons, VueUse, and Pinia are recommended engineering defaults, not approved decisions of this ADR; confirm them before implementation.

## Alternatives considered

- **Hand-built components and custom CSS:** maximum control but high accessibility risk and repeated effort for menus/dialogs/tooltips/focus management.
- **shadcn-vue / Radix Vue lineage:** Reka UI is the Vue 3 headless primitive library in that ecosystem; choose Reka UI directly rather than copying generated component code with its own styling assumptions.
- **PrimeVue, Vuetify, or another full component framework:** fast to start but heavier visual opinions and theming layers that conflict with the custom Amp-inspired shell and token contract.
- **Tailwind v3 or another atomic CSS engine:** Tailwind v4 is the approved version; older versions or alternate engines add migration/friction without a product benefit.
- **Reka UI + Tailwind CSS v4 (chosen):** accessible behavior with design-system-controlled styling and tokens.

## Rationale

Reka UI provides accessible primitives while keeping markup and styling under Lingora's control. Tailwind v4 supports CSS-first theme tokens and utility composition, matching the design system's token-driven implementation. This combination lets the small team build the exact shell/components in DESIGN.md while staying close to accessible interaction patterns. It also makes the no-purple and contrast rules enforceable in tokens and component review.

## Consequences

- The team owns wrapper components around Reka primitives and must test their accessibility, keyboard, focus, and state behavior.
- Tailwind utility classes and token mapping need conventions so components stay readable and consistent with DESIGN.md.
- Design token or Tailwind major upgrades require visual/accessibility regression checks, including the no-purple scan and contrast checks.
- No full component library supplies every screen; custom components and states are still required.
- The design-system open decisions (navigation timing, theme default, mono licensing, accent role, XP visibility, unprototyped screens) remain open.

## Open items

- Confirm exact Reka UI and Tailwind v4 versions and token/theme setup at implementation.
- Confirm recommended icon/composable/state defaults (Lucide Vue, VueUse, Pinia).
- Build/verify missing full-workspace screens (capture/import, AI provider disclosure, Practice, Settings/privacy including backup controls) in a later design pass.
- Keep the no-purple rule machine-checked in CI or showcase verification where practical.
