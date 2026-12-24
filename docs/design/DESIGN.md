# Lingora Design System v1.0

**Status:** v1.0, approved for Milestone 1 implementation  
**Published:** 24 December 2026  
**Owner:** Bobby (Lingora)  
**Canonical sources:** [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4), [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b), [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf), and the latest [Lingora Amp redesign prototype](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1)  
**Interactive showcase:** [Lingora Design System v1.0 · Interactive showcase](https://ampcode.com/artifacts/lingora-design-system-v1-0-interactive-showcase-46418d78-7fe6-4687-8939-33ca301d8c19?version=1) (source: [`design-system/index.html`](../../design-system/index.html))  
**Notion record:** [Lingora Design System v1.0](https://app.notion.com/p/4401bd17ad888196bb9acf94f4c785dc) (child of Projects / Lingora)  
**Reference audit:** [ampcode.com](https://ampcode.com) and its accessible stylesheets (`app.c95911d4677b112f.css`, `app-shell-routes.33b95d4d3d85c5b6.css`, `app-shell-lib.edd736d1427f800a.css`), fetched 24 December 2026

**Architecture implementation note (24 December 2026):** Approved Milestone 1 implementation uses Nuxt 4/Vue 3/TypeScript with Reka UI and Tailwind CSS v4; the no-violet/purple/magenta guardrail below remains mandatory. Approved automatic encrypted versioned snapshots to private Cloudflare R2 plus manual JSON export/restore add backup controls alongside local storage and remote AI; full cloud sync remains later. The unprototyped Settings/privacy disclosure screen (open decision 7) should explain local storage, encrypted backup, sync, and remote AI separately, with provider/excerpt disclosure preserved.

This document is the implementation contract for Lingora's interface. It defines the light and dark tokens, typography, spacing, icons, components and states, responsive layouts, keyboard behavior, and accessibility requirements. Design values here supersede the prototype where they differ; section 9 lists every deliberate change.

---

## 1. Product context and design principles

Lingora turns material Bobby already enjoys into English he can use without prompting. The core loop is fixed:

1. **Capture** an interesting phrase in a real source, together with its sentence and source position.
2. **Discuss** the source with Tutor. Corrections arrive as natural recitation and stay inspectable.
3. **Wait** at least 24 hours. The source, phrase, and prior notes stay hidden during recall.
4. **Use** the phrase in a new situation, with a blank composer before any feedback.
5. **Explain** what happened and when the phrase returns. A valid paraphrase is inconclusive evidence, never an English error.

### Design principles

| Principle | What it means in the interface |
| --- | --- |
| **The sentence stays in view** | Explain, Save, and Tutor keep the selected expression and its source sentence pinned in a quote card. On narrow screens, closing Tutor returns to the same line. |
| **One clear next action** | Each screen leads with a single primary action: Open article, Save phrase for review, Start review, Get feedback. Resume reading stays secondary. |
| **Calm workspace density** | The shell follows Amp's quiet workspace layout: a 48px rail, a 256px sidebar, a 48px top bar, fine borders, and compact 13px UI type. There are no decorative feeds, badges of shame, or confetti. |
| **Show the size of a task, hide its answer** | Home describes the due review without revealing the phrase, source title, excerpt, or prior chat. "New situation" is stated before the task; the source returns only after submission. |
| **Explain the system** | Every result shows why it counted and when the item returns. XP marks completion only and never mixes with proficiency evidence. |
| **Trust at the boundary** | Local storage is the default. Before a remote AI request, the named provider and the exact excerpt are visible. Drafts survive failures, and nothing is scored when a request fails. |
| **Accessible by default** | WCAG 2.2 AA is the floor. Focus is always visible, touch targets reach 44px, meta text stays at 12px or larger, and color never carries meaning alone. |

### Visual direction and real Amp Code audit

The approved prototype established an Amp-derived workspace look. The audit of the live Amp Code site and its stylesheets confirmed the reference language:

| Reference | Observed in Amp Code | How Lingora uses it |
| --- | --- | --- |
| Canvas and surfaces | `--background: light-dark(#fafaf8, #0b0d0b)`; app shell `light-dark(oklch(92.971% .01478 132.48), #0b0d0b)`; app surface `light-dark(oklch(99% .01 131.32), #0c1516)`; composer `light-dark(#fafaf8, #0b0d0b)` | Green-tinted dark canvas `#0b1416`, surface `#0e181a`, elevated `#132023`; soft green light canvas `#f9fdf6`, surface `#f4f9f0`, elevated `#e9efe5`. |
| Shell geometry | Icon rail `--sidebar-width-icon: 3rem` (48px), sidebar `--sidebar-width: 16rem` (256px), scrollbar 10px | Identical rail 48px, sidebar 256px, top bar 48px, 10px scrollbars. |
| Type | `--font-sans` system stack; `--font-mono: "Berkeley Mono", monospace`; base `--text-base: .8125rem` (13px); 4px `--spacing`; weights 400/500/600 | Same system sans and 13px base, same 4px grid, Berkeley Mono with local mono fallbacks. Meta type is raised to a 12px minimum. |
| Shape | Base `--radius: .5rem`; pill-shaped primary buttons on the marketing site; rounded cards, composer, and popovers in the workspace | 5/7/8/10/12/14/18px radius scale. Primary buttons are 8px (compact) to 10px (large) rounded rectangles; send is circular. |
| Color roles | Primary `color-mix(in srgb, background 5%, foreground)`; success `light-dark(#2f8052, #54b879)`; warning `light-dark(#a07013, #d6a038)`; destructive `light-dark(#c44f4a, #d67670)`; link `light-dark(#286bbd, #6ca0e0)`; focus ring uses foreground/link | Kept the near-monochrome ink primary and the blue link, green success, amber warning, red danger families. Lingora darkens light-mode status text and controls borders so every text pair passes 4.5:1 and every control boundary passes 3:1. |
| Interaction | Ghost and outline buttons, 30px icon buttons (`size-7.5`), quiet hover fills, popovers over a dim scrim, focus-visible outlines with 2px offset | Same hierarchy and density. Touch targets expand to 44px under `pointer: coarse`. |

**Palette guardrail:** no violet, purple, or magenta hue appears in any layer, including charts, selection, focus, avatars, illustrations, and errors. Every chromatic value sits in the green (130–165°), teal (165–195°), blue (205–230°), amber (30–55°), or red (0–20°) bands. Neutral surfaces carry a trace of green or teal. This rule is machine-checkable and the showcase verifies it.

---

## 2. Brand, voice, and copy

### Logo

The mark is an open book drawn with 1.8px strokes and a single filled accent dot ("spark") at the upper right. It reads as reading plus recall.

```html
<svg class="brand-logo" viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" focusable="false">
  <path class="book" d="M14 5.2C11.7 3.8 8.6 3.4 5.5 4.1v16.1c3.1-.7 6.2-.3 8.5 1.1 2.3-1.4 5.4-1.8 8.5-1.1V4.1c-3.1-.7-6.2-.3-8.5 1.1Z"/>
  <path class="book" d="M14 5.2v16.1M7.2 9.2c1.4-.2 2.7 0 3.9.6M7.2 13c1.4-.2 2.7 0 3.9.6M16.9 9.8c1.2-.6 2.5-.8 3.9-.6M16.9 13.6c1.2-.6 2.5-.8 3.9-.6"/>
  <circle class="spark" cx="21" cy="7" r="2.1"/>
</svg>
```

- `.book { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }`
- `.spark { fill: var(--link); }`
- Use at 24px in the rail and 22px beside the 17px/650 wordmark. Minimum size: 16px. Clear space: 25% of the mark's height on all sides. Do not stretch, outline, or add gradient. The spark uses `--link`, never purple.
- App icon: mark centered at 62% of a 512px rounded square (`--bg`), with 12% safe padding for maskable icons.

### Voice

Write like a careful tutor: direct, specific, and unhurried. Address Bobby as "you". Prefer concrete verbs and the exact interval. Never shame a skip, never call a valid paraphrase an error, and never imply that XP or a written result proves spoken fluency.

| Context | Pattern | Example | Avoid |
| --- | --- | --- | --- |
| Due task | Effort + constraint, no target words | "One writing review is ready. About 1 minute." | "Review 'at scale' now!" |
| Hidden source | State what is hidden and why | "Source and yesterday's notes are hidden during this review." | "No cheating." |
| Hint | State the consequence before use | "Hint is recorded as an assisted attempt." | Silent hint. |
| Schedule | Verdict + next date + reason | "You used 'at scale' naturally without help. Next try in three days." | "Great job! Streak +1." |
| Paraphrase | Accept English, name evidence gap | "Your advice makes sense. Recall of the original expression is inconclusive." | "Wrong phrase." |
| Failure | Protect the draft and the record | "Tutor unavailable. Your draft is safe. Nothing was scored." | "Submission failed." |
| Privacy | Name the provider and excerpt | "Sends your draft and the scenario to OpenAI. Saved locally: source, drafts, attempts." | "We value your privacy." |
| Empty evidence | Say so plainly | "No score yet. Complete one delayed review to see evidence." | "0% mastery." |
| Chinese help | On demand, tagged `lang="zh-CN"` | "中文解释 · 大规模地。" | Mixing Chinese into primary UI copy. |

**Vocabulary:** independent use, assisted use, valid paraphrase, recall inconclusive, skipped, request failed, next review, participation XP, provisional. Retire "wrong" for paraphrases, "streak lost", "failed test", and "mastered" for CEFR claims.

---

## 3. Foundations

### 3.1 Color and tokens

Both themes are first-class. Apply the active theme on `<html data-theme="dark|light">` and set `color-scheme`. Resolve first launch from `prefers-color-scheme` with dark as the fallback; a manual choice persists per device and overrides the system. Update `<meta name="theme-color">` to `#0b1416` in dark and `#f9fdf6` in light.

#### Copy-ready tokens

```css
:root {
  /* Type */
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue",
    "FreeSans", "Noto Sans", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", Arial, sans-serif,
    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
  --font-mono: "Berkeley Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas,
    "DejaVu Sans Mono", monospace;
  --fw-regular: 400;
  --fw-medium: 500;
  --fw-label: 550;
  --fw-semibold: 600;
  --fw-display: 650;

  --text-caption: 0.75rem;      /* 12px */
  --text-ui: 0.8125rem;         /* 13px */
  --text-body-sm: 0.84375rem;   /* 13.5px */
  --text-body: 0.9375rem;       /* 15px */
  --text-reading: 1.09375rem;   /* 17.5px */
  --text-title-sm: 0.9375rem;   /* 15px */
  --text-title-md: 1.125rem;    /* 18px */
  --text-title-lg: clamp(1.375rem, 2.4vw, 1.625rem);   /* 22 to 26px */
  --text-title-xl: clamp(1.5625rem, 2.8vw, 1.9375rem); /* 25 to 31px */
  --text-display: clamp(1.75rem, 3.2vw, 2.25rem);      /* 28 to 36px */
  --text-metric: 1.6875rem;     /* 27px */

  /* Spacing: 4px grid with 2px half-step */
  --space-0: 0;
  --space-0-5: 2px;
  --space-1: 4px;
  --space-1-5: 6px;
  --space-2: 8px;
  --space-2-5: 10px;
  --space-3: 12px;
  --space-3-5: 14px;
  --space-4: 16px;
  --space-4-5: 18px;
  --space-5: 20px;
  --space-6: 24px;
  --space-7: 28px;
  --space-8: 32px;
  --space-9: 36px;
  --space-10: 40px;
  --space-11: 44px;
  --space-12: 48px;
  --space-14: 56px;
  --space-16: 64px;

  /* Radius */
  --radius-xs: 5px;
  --radius-sm: 7px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 12px;
  --radius-2xl: 14px;
  --radius-3xl: 18px;
  --radius-full: 999px;

  /* Icons */
  --icon-xs: 12px;
  --icon-sm: 14px;
  --icon-md: 16px;
  --icon-lg: 18px;
  --icon-xl: 20px;
  --icon-brand: 24px;
  --icon-stroke: 1.75;

  /* Layout */
  --rail-w: 48px;
  --sidebar-w: 256px;
  --topbar-h: 48px;
  --tutor-w: 370px;
  --thread-w: 42rem;
  --article-w: 44rem;
  --home-w: 44rem;
  --library-w: 46rem;
  --insights-w: 48rem;
  --feedback-w: 44rem;
  --review-w: 42rem;
  --sheet-w: 560px;
  --drawer-w: min(86vw, 302px);
  --read-max: 42rem;
  --gutter: clamp(18px, 4vw, 52px);

  /* Controls */
  --control-h-sm: 28px;
  --control-h-md: 32px;
  --control-h-lg: 36px;
  --control-h-touch: 44px;
  --icon-btn: 30px;
  --icon-btn-touch: 44px;
  --send-btn: 32px;
  --send-btn-touch: 44px;
  --row-h: 34px;
  --row-h-touch: 44px;
  --composer-min: 48px;
  --composer-max: 180px;
  --bottom-nav-h: 50px;

  /* Focus and motion */
  --focus-width: 2px;
  --focus-offset: 2px;
  --dur-press: 80ms;
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 280ms;
  --ease-standard: cubic-bezier(.2, .8, .2, 1);

  /* Stacking */
  --z-sticky: 10;
  --z-topbar: 16;
  --z-sidebar: 18;
  --z-rail: 22;
  --z-bottomnav: 24;
  --z-backdrop: 44;
  --z-drawer: 50;
  --z-menu: 80;
  --z-tooltip: 90;
  --z-sheet: 100;
  --z-toast: 110;
}

html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0b1416;
  --surface: #0e181a;
  --surface-2: #132023;
  --rail: #0c1517;
  --composer-bg: #0b0e0d;
  --menu-bg: #101b1d;
  --tooltip-bg: #1a2729;
  --tooltip-fg: #f6fff5;
  --toast-bg: #1a2729;
  --toast-fg: #f6fff5;
  --toast-border: rgba(246, 255, 245, .24);
  --card: rgba(246, 255, 245, .035);
  --card-hover: rgba(246, 255, 245, .06);
  --hover: rgba(246, 255, 245, .07);
  --active: rgba(246, 255, 245, .11);
  --text: #f6fff5;
  --text-soft: #e2ebe0;
  --muted: #9ca49c;
  --faint: #8a968f;
  --border: rgba(246, 255, 245, .14);
  --border-soft: rgba(246, 255, 245, .09);
  --border-strong: rgba(246, 255, 245, .24);
  --border-control: #66736d;
  --border-control-hover: #7a8781;
  --composer-border: var(--border-control);
  --composer-focus: var(--focus);
  --composer-shadow: 0 1px 2px rgba(0, 0, 0, .28);
  --composer-focus-shadow: 0 0 0 3px rgba(108, 160, 224, .18);
  --user-bubble: #242c2d;
  --user-bubble-border: rgba(246, 255, 245, .12);
  --avatar-bg: #233532;
  --avatar-fg: #e8f2e5;
  --link: #7ab0f2;
  --info: #7ab0f2;
  --info-bg: rgba(108, 160, 224, .10);
  --info-border: rgba(108, 160, 224, .28);
  --selection: rgba(108, 160, 224, .24);
  --selection-line: #6ca0e0;
  --primary-bg: #f6fff5;
  --primary-fg: #0b0d0b;
  --primary-hover: #d3d9d3;
  --primary-active: #b7c0b7;
  --disabled-bg: #2a3634;
  --disabled-fg: #9aa69f;
  --success: #54b879;
  --success-bg: rgba(84, 184, 121, .10);
  --success-border: rgba(84, 184, 121, .28);
  --warning: #d6a038;
  --warning-bg: rgba(214, 160, 56, .10);
  --warning-border: rgba(214, 160, 56, .28);
  --danger: #e0837d;
  --danger-bg: rgba(214, 118, 112, .11);
  --danger-border: rgba(214, 118, 112, .30);
  --focus: #8ab8f4;
  --scrim: rgba(2, 7, 8, .58);
  --shadow-pop: 0 14px 36px rgba(0, 0, 0, .46), 0 2px 8px rgba(0, 0, 0, .28);
  --shadow-card: 0 1px 2px rgba(0, 0, 0, .18);
  --skeleton: rgba(246, 255, 245, .07);
  --skeleton-shine: rgba(246, 255, 245, .13);
  --scroll-thumb: rgba(246, 255, 245, .16);
  --chart-1: #7ab0f2;
  --chart-2: #54b879;
  --chart-3: #d6a038;
  --chart-4: #6fb8b2;
  --chart-grid: rgba(246, 255, 245, .09);
  --chart-axis: rgba(246, 255, 245, .24);
}

html[data-theme="light"] {
  color-scheme: light;
  --bg: #f9fdf6;
  --surface: #f4f9f0;
  --surface-2: #e9efe5;
  --rail: #f3f8f0;
  --composer-bg: #fafaf8;
  --menu-bg: #ffffff;
  --tooltip-bg: #0b0d0b;
  --tooltip-fg: #f9fdf6;
  --toast-bg: #0b0d0b;
  --toast-fg: #f9fdf6;
  --toast-border: rgba(11, 13, 11, .23);
  --card: rgba(11, 13, 11, .025);
  --card-hover: rgba(11, 13, 11, .045);
  --hover: rgba(11, 13, 11, .055);
  --active: rgba(11, 13, 11, .085);
  --text: #0b0d0b;
  --text-soft: #1e261f;
  --muted: #596259;
  --faint: #5f6a61;
  --border: rgba(11, 13, 11, .13);
  --border-soft: rgba(11, 13, 11, .08);
  --border-strong: rgba(11, 13, 11, .23);
  --border-control: #7a857c;
  --border-control-hover: #5f6a61;
  --composer-border: var(--border-control);
  --composer-focus: var(--focus);
  --composer-shadow: 0 1px 2px rgba(11, 13, 11, .04);
  --composer-focus-shadow: 0 0 0 3px rgba(35, 101, 182, .14);
  --user-bubble: #edf2ea;
  --user-bubble-border: rgba(11, 13, 11, .08);
  --avatar-bg: #dfe9db;
  --avatar-fg: #233525;
  --link: #2365b6;
  --info: #2365b6;
  --info-bg: rgba(35, 101, 182, .08);
  --info-border: rgba(35, 101, 182, .24);
  --selection: rgba(35, 101, 182, .15);
  --selection-line: #2365b6;
  --primary-bg: #0b0d0b;
  --primary-fg: #f9fdf6;
  --primary-hover: #262c26;
  --primary-active: #343a34;
  --disabled-bg: #dfe6dc;
  --disabled-fg: #566158;
  --success: #256b44;
  --success-bg: rgba(47, 128, 82, .10);
  --success-border: rgba(47, 128, 82, .28);
  --warning: #7d590c;
  --warning-bg: rgba(147, 103, 16, .10);
  --warning-border: rgba(147, 103, 16, .28);
  --danger: #b23b35;
  --danger-bg: rgba(184, 63, 57, .08);
  --danger-border: rgba(184, 63, 57, .28);
  --focus: #2365b6;
  --scrim: rgba(9, 15, 10, .36);
  --shadow-pop: 0 14px 34px rgba(11, 20, 14, .16), 0 2px 8px rgba(11, 20, 14, .08);
  --shadow-card: 0 1px 2px rgba(11, 13, 11, .03);
  --skeleton: rgba(11, 13, 11, .06);
  --skeleton-shine: rgba(11, 13, 11, .11);
  --scroll-thumb: rgba(11, 13, 11, .18);
  --chart-1: #2365b6;
  --chart-2: #256b44;
  --chart-3: #7d590c;
  --chart-4: #2f7774;
  --chart-grid: rgba(11, 13, 11, .08);
  --chart-axis: rgba(11, 13, 11, .23);
}
```

#### Semantic roles

| Token group | Tokens | Use |
| --- | --- | --- |
| Canvas | `--bg`, `--surface`, `--surface-2`, `--rail`, `--composer-bg`, `--menu-bg` | Page, sidebar and cards, raised controls and segment tracks, navigation rail, composer field, floating menus. |
| Text | `--text`, `--text-soft`, `--muted`, `--faint` | Primary text and titles; reading prose and message content; secondary labels and helper copy; timestamps, hints, and quiet metadata. `--faint` is still AA text, never disabled text. |
| Interaction | `--link`, `--selection`, `--selection-line`, `--hover`, `--active`, `--focus` | Links, due markers, active phrase highlight, hover and selected row fills, focus rings. Blue means "act or due", never "success". |
| Primary action | `--primary-bg`, `--primary-fg`, `--primary-hover`, `--primary-active` | Ink-filled primary buttons and the circular send button. Disabled uses `--disabled-bg` and `--disabled-fg`. |
| Status | `--success*`, `--warning*`, `--danger*`, `--info*` | Success and XP; hints and assisted states; errors and destructive actions; neutral informational callouts. Each group has text, tinted background, and decorative border. |
| Structure | `--border-soft`, `--border`, `--border-strong`, `--border-control`, `--border-control-hover` | Row separators; card and section borders; emphasized card borders and dividers; interactive field and secondary-button boundaries (3:1 minimum); hovered control boundary. |
| Overlays | `--scrim`, `--menu-bg`, `--tooltip-bg/fg`, `--toast-bg/fg/border`, `--shadow-pop`, `--shadow-card` | Drawers, sheets, menus, tooltips, toasts, and elevation. |
| Data | `--chart-1` to `--chart-4`, `--chart-grid`, `--chart-axis` | Reports and figure lines. Charts always carry direct labels and a table alternative. |

#### Contrast verification

Measured with WCAG 2.x relative luminance. Minimums: 4.5:1 for text under 18.66px bold or 24px regular; 3:1 for large text, UI boundaries, and focus indicators. Every pair below passes.

| Pair | Dark on bg / surface / surface-2 | Light on bg / surface / surface-2 | Requirement |
| --- | --- | --- | --- |
| `--text` | 18.24 / 17.64 / 16.32 | 18.96 / 18.26 / 16.67 | 4.5:1 |
| `--text-soft` | 15.27 / 14.77 / 13.66 | 15.09 / 14.54 / 13.27 | 4.5:1 |
| `--muted` | 7.29 / 7.05 / 6.52 | 6.15 / 5.93 / 5.41 | 4.5:1 |
| `--faint` | 6.08 / 5.87 / 5.43 | 5.49 / 5.28 / 4.82 | 4.5:1 |
| `--link` and `--focus` | 8.28 / 8.01 / 7.41 | 5.66 / 5.45 / 4.97 | 4.5:1 text, 3:1 focus |
| `--success` | 7.56 / 7.31 / 6.76 | 6.25 / 6.02 / 5.50 | 4.5:1 |
| `--warning` | 7.94 / 7.68 / 7.11 | 6.17 / 5.94 / 5.43 | 4.5:1 |
| `--danger` | 6.85 / 6.62 / 6.13 | 5.72 / 5.51 / 5.03 | 4.5:1 |
| `--border-control` | 3.76 / 3.64 / 3.37 | 3.73 / 3.59 / 3.28 | 3:1 UI |
| `--chart-4` | 8.15 / 7.88 / 7.29 | 5.09 / 4.90 / 4.47 | 3:1 graphics |

| Pair | Dark | Light | Requirement |
| --- | --- | --- | --- |
| Primary text on primary bg / hover / active | 19.08 / 13.59 / 10.44 | 18.96 / 13.88 / 11.33 | 4.5:1 |
| Disabled fg on disabled bg | 4.97 | 5.08 | 4.5:1 (readable disabled label) |
| Tooltip / toast text on fill | 15.04 | 18.96 | 4.5:1 |
| Success text on tinted surface | 6.26 | 5.32 | 4.5:1 |
| Warning text on tinted surface | 6.59 | 5.24 | 4.5:1 |
| Danger text on tinted surface | 5.79 | 4.92 | 4.5:1 |
| Info text on tinted surface | 6.91 | 4.88 | 4.5:1 |
| Body text on selection over surface | 11.72 | 14.81 | 4.5:1 |
| `--muted` / `--faint` on `--user-bubble` | 5.57 / 4.64 | 5.58 / 4.97 | 4.5:1 |

**Rules**

- Borders on cards, menus, and dividers are expressive and may use `--border`, `--border-soft`, or `--border-strong`. Any boundary that is required to identify an input, textarea, select, or secondary control uses `--border-control` (3:1) and `--border-control-hover`.
- Tinted status surfaces are decorative at roughly 1.1:1 against cards. Status always pairs a 14–16px icon or dot with a text label or count. Color alone never carries state.
- `--faint` is for quiet, non-essential metadata. Essential status, hints, and error text use `--muted`, `--text-soft`, or the status token.
- Disabled controls use `--disabled-bg` and `--disabled-fg`, keep `aria-disabled` or `disabled` semantics, and never rely on low opacity alone.
- No gradients on functional surfaces. The only permitted decoration is a subtle radial orb on marketing pages, using green or teal, never violet.

### 3.2 Typography

Use the system sans stack for all UI and reading, with `FreeSans` as the Linux fallback before `Noto Sans` (the prototype's stack prevented wide CJK fallback spaces in Linux Chromium). Use `--font-mono` for figure labels, keyboard hints, token names, and compact code. No web font is required, which keeps the installed PWA functional offline.

| Role | Token | Size | Line height | Weight | Tracking | Use |
| --- | --- | --- | --- | --- | --- | --- |
| Display | `--text-display` | clamp 28–36px | 1.16 | 650 | -0.035em | Article title (`h1` in Reader). |
| Title XL | `--text-title-xl` | clamp 25–31px | 1.16 | 650 | -0.032em | Screen title on Home, Library, Insights. |
| Title LG | `--text-title-lg` | clamp 22–26px | 1.2 | 650 | -0.028em | Review scenario, feedback verdict. |
| Title MD | `--text-title-md` | 18px | 1.3 | 600 | -0.018em | Task card title, saved phrase heading. |
| Title SM | `--text-title-sm` | 15px | 1.35 | 600 | -0.012em | Card headings, next-review title, source title. |
| Reading | `--text-reading` | 17.5px (17px mobile) | 1.68 (1.62 mobile) | 400 | 0 | Article body. Max width `--read-max` (42rem). |
| Body | `--text-body` | 15px | 1.6 | 400 | 0 | Composer input (15.5/1.55), review scenario (15.5/1.66). 16px minimum on mobile inputs. |
| Body SM | `--text-body-sm` | 13.5px | 1.6 | 400 | 0 | Card body copy, tutor replies, user bubbles. |
| UI | `--text-ui` | 13px | 1.5 | 400–550 | 0 | Base UI, sidebar rows, menu items, buttons at lg. |
| Label | `--text-caption` | 12px | 1.3 | 500–550 | 0.005em | Section labels, meta badges, helper labels, status labels. |
| Caption | `--text-caption` | 12px | 1.45 | 400 | 0 | Footnotes, timestamps, draft status, quiet metadata, keycaps. |
| Metric | `--text-metric` | 27px | 1.1 | 650 | -0.032em | Metric values. Always `font-variant-numeric: tabular-nums`. |
| Mono | `--font-mono` | 12px | 1.4–1.5 | 400–500 | 0.01em | Figure labels, code, token names. |

**Implementation rules**

- Base `body`: `font: var(--text-ui)/1.5 var(--font-sans); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;`.
- Titles use `text-wrap: balance`; paragraphs over two lines use `text-wrap: pretty`.
- Metrics, step numbers, counts, and dates use `font-variant-numeric: tabular-nums`.
- Buttons: 12px (small), 12.5–13px (medium), 13px (large), weight 550, line-height 1.
- Reading paragraphs: 18px bottom margin, 42rem max width. At 17.5px this is about 68–76 Latin characters per line.
- No text below 12px. Keycap badges and figure labels are 12px, not 10.5px.
- Text containers use `min-height`, never fixed `height`, so 200% text zoom and browser text-spacing overrides do not clip.
- Set `lang="zh-CN"` on every Chinese explanation container. Keep Chinese help inside disclosures, not mixed into the default English copy.
- Font weights 600–650 are requested explicitly; on platforms whose UI font lacks those weights, browsers round to 600 or 700 without layout change.

### 3.3 Spacing, sizing, shape, elevation, and motion

**Spacing.** All margins, paddings, and gaps use the 4px grid (`--space-*`). Half-step tokens (2px, 6px, 10px, 14px, 18px) are allowed for compact controls and icon alignment. Page rhythm: 32–34px top on desktop, 24px top on mobile; 48px bottom desktop, 32px mobile; 24px between major blocks, 16px inside cards.

**Control sizing**

| Control | Desktop / fine pointer | Coarse pointer or touch | Notes |
| --- | --- | --- | --- |
| Button small / medium / large | 28 / 32 / 36px height | 44px | Horizontal padding 8 / 12 / 14px. |
| Icon button | 30×30px | 44×44px | Top bar, drawer, sheet, sidebar footer. |
| Send button | 32×32px circle | 44×44px | Minimum 44px touch target; icon 17px. |
| Rail item | 36×36px | 44×44px | Rail width stays 48px; touch icons center at 44px. |
| Chip button | 28px | 44px | Hint in the review composer; Use example in the Tutor composer. |
| Menu item | min 34px | min 44px | Includes 6px vertical padding. |
| Sidebar / list row | min 34px | min 44px | Sub-label allowed below title. |
| Segmented button | 32px | 44px | Container padding 4px, gap 5px. |
| Input / select | 36px | 44px | Text 16px on mobile to prevent iOS zoom. |
| Bottom tab | hidden below 760px | min 50px + safe area | Icon 20px + 12px label. |
| Phrase target | inline text | 44×44px minimum via pseudo-element | Pseudo-element hit area must not overlap adjacent phrases. |

**Shape tokens**

| Token | Value | Applied to |
| --- | --- | --- |
| `--radius-xs` | 5px | Tags, keycaps, inline phrase. |
| `--radius-sm` | 7px | Icon buttons, menu rows, sidebar rows, chip buttons, tooltips, segmented buttons. |
| `--radius-md` | 8px | Small and medium buttons, inputs, select. |
| `--radius-lg` | 10px | Large buttons, segmented container. |
| `--radius-xl` | 12px | Menus, quote cards, user bubbles (tail corner 5px), compare cards. |
| `--radius-2xl` | 14px | Cards, composer, figure card, metric cards. |
| `--radius-3xl` | 18px | Bottom sheet and drawer top corners. |
| `--radius-full` | 999px | Send button, avatars, dots, scrollbar thumb, skeleton pills. |

**Elevation and borders**

| Level | Token | Value | Use |
| --- | --- | --- | --- |
| Flat | none | border only | Sidebar, top bar, cards at rest use 1px `--border` or `--border-soft`. |
| Card | `--shadow-card` | `0 1px 2px rgba(0,0,0,.18)` dark; `.03` light | Task, source, and saved cards. |
| Pop | `--shadow-pop` | `0 14px 36px rgba(0,0,0,.46), 0 2px 8px rgba(0,0,0,.28)` dark; `0 14px 34px rgba(11,20,14,.16), 0 2px 8px rgba(11,20,14,.08)` light | Menus, tooltips, drawer, sheet, toasts. |

**Motion**

| Interaction | Duration | Easing | Property |
| --- | --- | --- | --- |
| Press feedback | 80ms | linear | `transform: translateY(1px)` on send only. |
| Hover, color, border | 120ms | ease | background-color, color, border-color. |
| Drawer slide | 200ms | `--ease-standard` | transform and visibility. |
| Menu, tooltip fade | 120ms | ease | opacity, transform 3px. |
| Reduced motion | 0.001ms | none | All transitions and animations collapse under `prefers-reduced-motion: reduce`; smooth scroll becomes instant; skeleton shimmer stops. |

Only transform, opacity, and color animate. Never animate layout transitions on reading content. Focus and hover feedback must exist without motion.

### 3.4 Iconography

- **Grid:** 24×24px viewBox, 2px padding on each side so strokes stay inside the live area.
- **Stroke:** `fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round;`. Send arrow uses 2px. Filled elements are limited to 1.4px radius dots in `more` and solid status dots.
- **Sizes:** 12px inline metadata (rare), 14px meta badges and labels, 16px menu, sidebar, and card icons, 18px buttons and top bar, 20px rail and bottom nav, 24px brand mark. Never scale below 12px or rasterize.
- **Color:** icons inherit currentColor. Decorative icons sit at `--muted`; active or primary icons use `--text`; status icons use the matching status token.
- **Labels:** icon-only controls require `aria-label` and a tooltip where meaning is not universal. Decorative icons use `aria-hidden="true" focusable="false"`. Icons never replace visible labels on primary actions.

| Group | Icons |
| --- | --- |
| Destinations | `home`, `sparkles` (Tutor), `library`, `message` (Practice), `bookmark` (Knowledge), `review`, `chart` (Insights) |
| Actions | `arrow-up` (send), `arrow-right`, `arrow-left`, `check`, `x`, `more`, `panel-left`, `search`, `upload`, `replay`, `pen`, `trash`, `lock`, `bookmark-check`, `calendar`, `clock`, `settings` |
| Communication | `file`, `book`, `folder`, `lightbulb`, `languages`, `info`, `alert`, `link`, `speaker`, `mic`, `tag` |
| Disclosure and theme | `chevron-right`, `chevron-down`, `sun`, `moon` |

**Usage rules**

- Pair every status dot with text or a count. A dot alone is decoration.
- Use `chevron-right` inside `details/summary` and rotate it 90° when open. Use `chevron-down` only for menus and selects.
- `lock` explains why content is hidden; do not use it decoratively for premium gating.
- `sparkles` marks AI-generated Tutor content and the Tutor surface. Do not place it on every action.
- The brand mark is the only multi-part SVG. Do not build new brand glyphs from icon parts.
- Touch targets meet the sizes in 3.3 even when the glyph stays 18–20px.

---

## 4. Components and states

Every component below lists its anatomy, tokens, states, keyboard behavior, and ARIA contract. Shared rules:

- **Focus:** `:focus-visible { outline: var(--focus-width) solid var(--focus); outline-offset: var(--focus-offset); border-radius: inherit; }`. Never remove the outline without an equivalent 3:1 indicator. In forced-colors mode, use `outline: 2px solid CanvasText`.
- **Hover:** only under `@media (hover: hover) and (pointer: fine)` or implemented with `:hover` guarded so touch does not leave sticky states. Active/pressed feedback is separate.
- **Loading:** disable repeated submission, set `aria-busy="true"` on the region, preserve width, keep the draft, and announce status in the live region. Skeleton blocks use `aria-hidden="true"` with an `aria-busy` container.
- **Errors:** inline near the cause, `role="alert"`, icon plus text plus recovery action. Never clear drafts or move due dates on a technical failure.
- **Touch:** under `@media (pointer: coarse)`, all interactive controls meet 44×44px; desktop density remains unchanged.

### 4.1 App shell

**Anatomy**

1. **Rail** (`48px`, `--rail`, right border): logo (36×36), primary destinations (36×36, 4px gap), spacer, avatar button (34×34). Active item gets `--active` fill and `--text`; inactive is `--muted`. Due review shows a 6px `--link` dot with a 2px `--rail` ring. Tooltips appear to the right after 180ms hover or focus.
2. **Sidebar** (`256px`, `--surface`, right border): 48px header with brand, status strip (`1 due`, `0 done`, `Day 2`), scroll area with groups (`Review`, `Library`, `Saved`), footer with avatar, user name, "Personal workspace", and More button.
3. **Main pane**: 48px top bar (sidebar toggle under 1024px, context icon 22px + title 13px/550, workspace chip, theme toggle, More menu), scrollable screen body, optional bottom composer dock.
4. **Bottom navigation** (under 760px): 5 equal tabs (Home, Library, Review, Insights, More) with 20px icons and 12px labels; active fill `--active`; due dot on Review; bottom safe-area padding.
5. **Drawer** (760–1023px): sidebar slides over the main pane from the rail edge, 256px wide, `--scrim` backdrop, focus trapped, Esc and backdrop close, focus returns to the toggle.

**States and responsive behavior**

| State | Behavior |
| --- | --- |
| Active destination | `aria-current="page"` on rail item, sidebar row, or bottom tab. Feedback maps to Review. Reader maps to Library. |
| Sidebar row | Default text `--text`; hover `--hover`; active/current `--active`; muted/locked uses `--muted` with lock icon; title 13px and sub-label 12px `--muted`, ellipsis. |
| Drawer open | `aria-expanded="true"` on toggle; sidebar translated to 0; backdrop button labelled "Close sidebar"; focus moves to Close button; Tab is trapped; Esc closes. |
| Review active | Library row becomes "Source hidden during review" with lock icon and sub-label "Reopens after you finish." Saved group shows a hidden-during-recall note. |
| Page scroll | Main scroll region is the screen container. Reader locks the outer scroll at ≥1200px and scrolls article and Tutor independently. |
| Theme switch | Sun/moon icon updates label ("Switch to light theme" / "Switch to dark theme"), `aria-pressed` is not used on the top bar toggle; announce the new theme through the live region. |

**ARIA landmarks:** `<aside aria-label="Destinations">` for rail, `<aside id="sidebar" aria-label="Workspace sidebar">` for sidebar, `<header>` top bar, `<main id="main">` screen, `<nav aria-label="Primary">` bottom rail and bottom nav. Add a skip link ("Skip to main content") as the first focusable element.

### 4.2 Buttons and controls

#### Button

| Variant | Default | Hover | Active | Disabled / loading |
| --- | --- | --- | --- | --- |
| Primary | `--primary-bg` fill, `--primary-fg` text, 1px transparent border | `--primary-hover` | `--primary-active` | `--disabled-bg` fill, `--disabled-fg` text; loading keeps label + 14px spinner, `aria-busy="true"`. |
| Outline / secondary | `--surface` fill, `--text`, 1px `--border-control` | `--hover` fill, `--border-control-hover` | `--active` fill | Disabled tokens; no hover. |
| Ghost | transparent, `--muted` text | `--text` text, `--hover` fill | `--active` fill | `--faint` text, no fill. |
| Danger | `--danger-bg` fill, `--danger` text, 1px `--danger-border` | `color-mix` 6% more danger tint or `--card-hover` | `--active` | Disabled tokens. |

- Sizes: small 28px / 12px / radius 8; medium 32px / 12.5–13px / radius 8; large 36px / 13px / radius 10. Padding inline 8 / 12 / 14px. Gap 6px; icon 15px.
- Font weight 550, line-height 1, `white-space: nowrap`, `justify-content: center`. On narrow action rows, buttons may grow `flex: 1 1 auto`.
- Focus ring uses `:focus-visible`; outline offset 2px. A loading button keeps `disabled` or `aria-disabled="true"` and prevents double submit.
- Buttons are `<button type="button">` unless submitting a form. Navigation uses `<a>` styled as a button, with `role` omitted. Links inside prose keep `--link` color and underline on hover/focus.

#### Icon button, chip button, send button

- **Icon button:** 30×30px desktop, 44×44px coarse; radius 7px; color `--muted`; hover `--hover` fill and `--text`; expanded state `--active` fill and `--text`. Icon 18px. Required `aria-label`; tooltip optional, suppressed while its menu is open.
- **Chip button (composer):** height 28px desktop / 44px touch; padding 0 8px; radius 7px; 12px/500; `--muted`; hover `--hover` and `--text`; icon 15px. Used for Hint in the review composer and Use example in the Tutor discussion composer. The review composer never offers Use example because it would leak the hidden target phrase. Hint button has `title` and `aria-describedby` explaining that using a hint records an assisted attempt; once used it is replaced by the text "Hint used".
- **Send button:** 32×32px circle desktop / 44×44px coarse; `--primary-bg`/`--primary-fg`; hover `--primary-hover`; active translateY(1px); disabled `--disabled-bg`/`--disabled-fg`. Icon `arrow-up` 17px, stroke-width 2. `aria-label` changes from "Send reply" / "Get feedback" to "Retry" after a failure. Disabled until trimmed input is non-empty.

#### Segmented control

- Container: 2 equal columns (or N), gap 5px, padding 4px, radius 10px, `--card` fill, 1px `--border`.
- Buttons: min-height 32px desktop / 44px touch, radius 7px, 12.5px/500, `--muted`; hover `--text` + `--hover`; pressed `aria-pressed="true"` gets `--surface-2` fill, `--text`, `--shadow-card`.
- Used for Dark / Light appearance and for switching outcome scenarios in the showcase. Group has `aria-label`; buttons carry `aria-pressed`. All buttons are tab stops; Enter or Space activates.

#### Select and text input

- Height 36px desktop / 44px touch; padding 0 12px; radius 8px; `--composer-bg` or `--surface`; 1px `--border-control`; text 13px `--text`; placeholder `--muted`.
- Hover `--border-control-hover`; focus `--border-control` becomes `--focus` plus 3px `--selection` halo; disabled tokens.
- Select has a 16px `chevron-down` with 8px right padding; label is always visible or `aria-label` is explicit. Error state: `--danger-border` border + error text below with `role="alert"`.

#### Tags, pills, status dots, and keycaps

| Element | Spec | Semantics |
| --- | --- | --- |
| Mini tag | 20px height, padding 1px 6px, radius 5px, 1px `--border`, 12px/500 `--muted`, optional 12px icon | Metadata such as "Hint recorded", "Phrase saved". |
| XP pill | 26px height, padding 4px 9px, radius 7px, `--card` fill, 1px `--border`, 12px/500 `--muted`, 14px `--success` icon | "Completed · 10 XP". XP marks completion only; the label states "participation only" wherever totals are summarized. |
| Status dot | 7px circle; due `--link`, done `--success`, wait `--warning`, read `--text-soft`, saved `--link`, idle `--faint` | Always adjacent to text such as "Written review · 1 of 1". |
| Keycap badge | min 20px height, padding 1px 5px, radius 5px, 1px `--border`, 12px mono/500 `--muted` | Shortcut hints inside menus ("T"). |

### 4.3 Cards and containers

| Component | Spec | States and notes |
| --- | --- | --- |
| Task card | Padding 18px, `--surface` fill, 1px `--border`, radius 14px, `--shadow-card`. Head row: status (dot + 12px label) and right-aligned note (12px `--muted`). Title 18px/600; body 13.5px/1.6 `--muted`, max 37rem; actions 16px below. | Due variant uses `--border-strong` border. Never displays target phrase or source title during recall. Clickable areas are buttons/links inside, not the card. |
| Source card | Padding 17px 18px, `--surface`, 1px `--border`, radius 14px. 36px icon tile (`--card`, 1px `--border`, radius 10px); title 16px/600; meta 12px `--muted`; description 13px/1.55; primary action. | Hover only if whole card is a link; otherwise static. Shows mini tag "Phrase saved" when saved. Locked during recall. |
| Saved / knowledge card | Padding 16px 18px, `--surface`, 1px `--border`, radius 14px. Header icon + 12px `--muted`; term 18px/600; sentence 13.5px/1.58 `--text-soft` with `<mark>` on the phrase; meaning 13px `--muted` with 2px left border; actions. | Hidden during recall. `<mark>` uses `--selection` fill and `--text` color with 3px radius. |
| Quote card (Tutor) | Padding 12px 13px, `--card` fill, 1px `--border`, radius 12px. Source label 12px `--muted` with 13px icon; term 16px/600; sentence 13.5px/1.56 `--text-soft`; phrase highlighted. | Stays pinned above the Tutor explanation while discussing. |
| Locked / hidden card | Padding 26px 24px centered, max 32rem, `--surface`, 1px `--border`, radius 14px; 42px icon tile radius 12px; title 16px/600; body 13px/1.55 `--muted`. Inline locked note: padding 13px 14px, `--card`, 1px dashed `--border-strong`, radius 12px, 13px/1.5 `--muted`. | Explains what is hidden and when it returns. Contains a primary action back to review or article. |
| Metric card | Padding 16px, `--surface`, 1px `--border`, radius 14px. Label 12px/500 `--muted`; value 27px/650 tabular; caption 12px/1.45 `--muted`. | Value states: number (`4 of 7`), `No score`, or `Insufficient evidence`. Never show 0% as mastery. |
| Next-review card | Padding 15px 16px, `--surface`, 1px `--border`, radius 12px; 32px icon tile radius 9px; title 15px/600; body 12.5–13px `--muted`. | Shows next date and reason. Uses calendar icon, not a warning icon. |
| Compare card | `--surface`, 1px `--border`, radius 12px, overflow hidden; rows padded 14px 16px separated by 1px `--border`. Labels 12px `--muted`; answer bubble; source sentence 14px/1.62 `--text-soft`. | Rows: Your answer (with Hint used / No hint tag), Source sentence, and optional "A phrase that fits" for inconclusive outcomes. |

### 4.4 Composer

The composer is the primary input for recall, Tutor replies, and discussions. It must make draft safety, hint state, and submission status visible without competing with writing.

**Anatomy**

1. Optional error banner above the composer (`--danger-bg`, `--danger-border`, 16px alert icon `--danger`, 13px text, radius 10px, `role="alert"`).
2. Container: `--composer-bg`, 1px `--composer-border` (control boundary), radius 14px, `--composer-shadow`.
3. `textarea`: width 100%, `min-height: 48px`, `max-height: 180px`, padding 14px 16px 4px, font 15px/1.55, color `--text`, placeholder `--muted`, no resize handle, auto-grow via JS up to 180px then scroll. At `<760px`, font-size 16px.
4. Footer: min-height 44px, padding 6px 10px 10px; left side chip buttons and 12px status/hints; right side 32px send button.
5. Footnote (review composer): "Skip for now" ghost button on the left; shortcut hint "Enter to submit · Shift+Enter for a new line" on the right, hidden under 760px.

**States**

| State | Visual | Behavior |
| --- | --- | --- |
| Empty | Send disabled; no draft status text. | Submit does nothing. |
| Focus within | Border `--composer-focus`, 3px `--composer-focus-shadow`. | Textarea itself has no outline; the container ring is the visible focus indicator. In forced-colors mode, restore `outline: 2px solid`. |
| Typing | Draft stored locally per attempt; "Draft saved" appears at 12px `--muted`; send enabled when trimmed value is non-empty. | Auto-grow 48→180px. `input` event updates local draft before any network call. |
| Hint used | Hint chip replaced by "Hint used"; hint card appears above composer with `--warning` icon and title "Hint used · Assisted attempt"; meta row gains "Hint recorded" tag. | Hint use persists even if the panel closes or the review is skipped. |
| Submitting | Send shows spinner and `aria-busy="true"`; textarea remains readable and drafted. | Enter ignored while busy. No duplicate attempts or XP. |
| Failure | Error banner "Tutor unavailable. Your draft is safe. Nothing was scored."; send label becomes "Retry"; draft intact; inputs remain editable. | Closing or leaving preserves draft; retry reuses same attempt; no due date or interval change. |
| Skip | Footnote skip returns to Home and keeps the review due; draft and hint remain saved for resume. | Live region: "Review skipped. Draft kept; review stays due." |
| Success | Composer resets only after the result is stored; navigation moves to Feedback; focus lands on the verdict heading. | Replay restores the same due state without adding XP. |

**Keyboard and ARIA**

- `textarea` is labelled by the scenario question (`aria-labelledby`) or an explicit `aria-label` ("Your advice", "Reply to Tutor").
- `aria-describedby` points to the draft status, hint status, and shortcut hint. Use `enterkeyhint="send"`.
- `Enter` submits when `!shiftKey`, `!isComposing`, and `keyCode !== 229` (IME guard). `Shift+Enter` inserts a newline. `Cmd/Ctrl+Enter` also submits as a fallback. On screen readers and coarse pointers, the visible send button is always reachable and is the primary submit path.
- `Escape` in an overlay closes the overlay; in the composer it blurs only if the composer is inside a dismissible panel. Do not erase text on Escape.
- The error banner uses `role="alert"`; draft-save and status changes use a polite live region. Do not fire the live region on every keystroke.

### 4.5 Selectable phrase and inline disclosure

**Phrase**

```css
.phrase {
  display: inline;
  margin: 0 -3px;
  padding: 1px 3px;
  border: 0;
  border-bottom: 1.5px solid var(--selection-line);
  border-radius: var(--radius-xs);
  background: var(--selection);
  color: var(--text);
  font: inherit;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
  transition: background var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
}
.phrase:hover { box-shadow: 0 0 0 2px var(--selection); }
.phrase[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--selection); }
@media (pointer: coarse) {
  .phrase { position: relative; }
  .phrase::after { content: ""; position: absolute; inset: -10px -6px; min-height: 44px; }
}
```

- Use a `<button type="button">` inside the paragraph, never a click handler on a `<span>`. Set `aria-pressed` to reflect selection. Accessible name is the phrase itself; the surrounding sentence remains readable.
- Selecting a phrase opens or focuses Tutor, keeps the quote card visible, and moves focus to the phrase button after re-render, not into the panel unexpectedly. On <1200px, scroll Tutor into view without hiding the selected line; the user can dismiss Tutor back to the phrase.
- Long idioms and multi-word expressions are supported; keep `white-space: nowrap` only if the phrase fits within 320px, otherwise allow normal wrapping inside the phrase.

**Inline disclosure (`details/summary`)**

- Native `<details>` with `<summary>`. Summary is inline-flex, gap 4px, padding 3px 0, 12px/500 `--muted`, min-height 24px (44px touch); hover and focus-visible use `--text` and the focus ring. Chevron 13px rotates 90° over 120ms when `[open]`.
- Body: margin-top 5px, padding-left 10px, 2px `--border` left rule, 12.5px/1.55 `--muted`. Chinese help carries `lang="zh-CN"`.
- Used for "Simpler example", "中文解释", and "中文帮助". Content is collapsed by default. Multiple disclosures can stay open independently. Never hide essential task instructions inside a disclosure.

### 4.6 Tutor panel

**Anatomy**

- Desktop ≥1200px: 370px right column, `--surface`, left border, 44px header (`sparkles` 16px, "Tutor" 12.5px/600, right tag "Selection"), scrollable body, composer dock at bottom.
- Empty state: centered 38px icon tile, title "Select a phrase to begin" (14.5px/600), body 12.5px/1.55 `--muted`, example note card with bookmark icon.
- Selected state: quote card; "In plain English" label (12px/600 `--muted`) + 13.5px/1.58 `--text-soft` meaning; disclosure list ("Simpler example", "中文解释"); save action; thread.
- Save action: full-width primary button "Save phrase for review" with 36px height, helper "Saves 'at scale,' its sentence, source, and meaning to tomorrow's review." After save: `--success-bg` strip with `bookmark-check` icon, "Saved with the sentence", "First writing review in 24 hours. Tutor conversation kept too.", plus Back to Home (outline) and View in Library (ghost).
- Thread: Tutor row (22px avatar tile, 12px name `--muted`, message 13.5px/1.55 `--text-soft`) and user bubble (right aligned, `--user-bubble`, 1px `--user-bubble-border`, radius 12px 12px 5px 12px, padding 9px 11px, 13.5px/1.55, max-width 90%). Rephrase message includes a disclosure "Why 'keep up'?" and a ghost button "Dismiss rephrase"; after dismissal show a check note "Rephrase dismissed. Your wording stays above."
- Tutor modes (full workspace): a 12px label with menu/segmented control for Answer on request, Suggest, Coach, and Plan. Default order is natural rephrasing; corrections can be configured per activity in Settings. Milestone 1 ships selection-explanation and discussion only.

**Behavior and ARIA**

- `<aside aria-label="Tutor">`; the header and quote card stay sticky within the panel. Rephrase suggestions are never applied to the user's draft automatically; dismiss and inspect actions are explicit.
- Under 1200px, Tutor stacks below the article with a top border and follows the article in reading order. Selecting a phrase scrolls Tutor into view only after the selection is made and announces "Tutor opened for at scale."
- New Tutor replies are announced politely; focus returns to the reply textarea after sending.

### 4.7 Recall (Review) and feedback

#### Review screen

- Meta row: `review` icon + "Written review" · "1 of 1 · Day 2" + spacer + optional "Hint recorded" mini tag.
- Title: scenario title (22–26px/650). Scenario body up to 40rem, 15.5px/1.66 `--text-soft`; question emphasized in `--text` 600. Chinese help disclosure below.
- Hint card: `--card` fill, 1px `--border`, radius 10px, padding 11px 12px, 12.5px/1.5 `--muted`; 16px `lightbulb` icon in `--warning`; bold label "Hint used · Assisted attempt"; content gives the least help first (meaning cue, then partial form, then model). Hint use is recorded immediately.
- Source, phrase, article title, excerpts, and prior Tutor notes are absent from the DOM during recall, including tooltips and empty states. "New situation" is visible before the task.
- `Skip for now` lives in the composer footnote and returns to Home with the review still due.
- States: `no due yet` (empty card "Nothing due yet" / "Scheduled for tomorrow"), `due` (task card on Home + review screen), `resumed` (draft saved / hint recorded tags and "Resume review" label), `skipped` (stays due, draft preserved), `submitted` (navigates to feedback, never back into editable recall).

#### Feedback screen

**Verdict variants**

| Outcome | Title | Icon / color | Explanation and next step | Scheduling |
| --- | --- | --- | --- | --- |
| Independent use | "Independent use" | `check` / `--success` | "You used the expression on your own, so we'll leave a longer gap." | Advance one gap (1, 3, 7, 14, 30 days; repeat 30). |
| Valid paraphrase | "Valid paraphrase" | `info` / `--link` (neutral, not danger) | "Your advice makes sense... That leaves recall of the original expression inconclusive." "A phrase that fits" row shows a model phrase. "We'll try a different situation without counting this as a mistake." | Preserve gap level; try a different situation in 1 day. Two consecutive alternatives trigger prompt-quality check. |
| Assisted use | "Assisted use" | `lightbulb` / `--warning` | "The phrase fits the advice. You used a cue, so this shows what you can write with support." | Return in 1 day; rebuild from first gap. A same-session retry never counts as delayed success. |
| Recall inconclusive | "Recall inconclusive" | `info` / `--link` | "The tutor couldn't judge that response reliably... No error recorded." | Try a different situation in 1–2 days; no penalty. |
| Clear misuse (engine) | "Not quite yet" | `replay` / `--warning` | Explain the sense distinction, recast, invite repair. Repair stays separate from the first result. | Return in 1 day. |

- Header: meta row "Tutor feedback · Written review completed" with `sparkles`; title verdict; XP pill "Completed · 10 XP" aligned right. XP is awarded once per completed review, independent of verdict, and never duplicated on retry or replay.
- Explanation paragraph 14.5px/1.65 `--text-soft`, max 41rem.
- Compare card as in 4.3. The answer bubble highlights target-like spans with `<mark>`, and labels whether a hint was used.
- Chinese explanation disclosure under the compare card.
- Next-review card: `calendar` icon, title "Tomorrow · Day 3" / "In 3 days · Day 5", body reason including hint record if used. Day numbers come from actual completion time plus the gap; missed appointments are not stacked.
- Action row: View insights (primary), Back to Home (outline), Replay from same due state (ghost, replay icon). Note: "Replay restores today's due review so you can compare outcomes. It does not add extra XP."
- Live region announces the outcome, next gap, and day after submission. Focus moves to the verdict `h1` (`tabindex="-1"`).

### 4.8 Progress and insights

- Screen width 48rem, title "Written use" with XP pill; lead 14.5px/1.62 `--muted`: one assessed response is a starting point; speaking and listening need separate evidence.
- Metric grid: 2 columns ≥760px, 1 column below; gap 12px. Primary metric "Independent use" shows `independent of assessable` (for example "4 of 7"), caption "Independent uses ÷ assessable attempts." Never show a percentage without counts. Empty: "No score" with "Complete an assessable review to see evidence."
- Coverage card shows `assessable / due` with caption "Assessable items ÷ due items." Report both offer coverage and the independent-use fraction so skipping cannot hide weak results.
- Signal table (`role="group"` with accessible label, or a semantic table): rows for Independent use, Assisted use, Clear miss, Inconclusive, Skipped events, Failed requests. Each row: label + 12px hint, right-aligned tabular count. On <760px the hint hides; labels and counts remain.
- Empty evidence callout when there is no assessed attempt; dashed `--border-strong` border, radius 13px. Use "Insufficient evidence" when the denominator is zero.
- No CEFR estimate appears without evidence; any CEFR label is marked provisional. Speaking and listening evidence is never inferred from written use.
- Charts: use `--chart-1` to `--chart-4`, direct labels, 12px mono axis labels, grid `--chart-grid`, axis `--chart-axis`, and 2px rounded strokes. Provide a table fallback or adjacent counts. Never encode the only distinction by color: use labels, positions, or line styles.

### 4.9 Overlays: menu, bottom sheet, dialog, tooltip, toast

#### Menu (More actions)

- Trigger: 30px icon button with `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`. Menu: absolute right aligned below trigger, width 242px, padding 6px, `--menu-bg`, 1px `--border-strong`, radius 12px, `--shadow-pop`, `--z-menu`.
- Items: full width, min-height 34px (44px touch), padding 6px 9px, radius 7px, 13px, gap 9px, 16px icon `--muted`; hover/active `--hover`. Keycap at right (`T`). Separator 1px `--border`, margin 5px 2px. Destructive item uses `--danger` for text and icon.
- Keyboard: Enter/Space/ArrowDown opens and focuses first item; ArrowUp opens and focuses last; ArrowUp/ArrowDown cycle, Home/End jump, Esc closes and returns focus to trigger, Tab closes and moves to next control; outside click closes. `role="menu"`, items `role="menuitem"`, separator `role="separator"`. Menu items that navigate use `<a role="menuitem">`; actions use `<button role="menuitem">`.

#### Bottom sheet / dialog

- Backdrop: fixed inset 0, `--scrim`, `--z-backdrop`; clicking closes. Sheet: fixed bottom center, width `min(100%, 560px)`, max-height 84dvh, overflow-y auto, `--surface`, 1px `--border-strong` (no bottom border), radius 18px 18px 0 0, `--shadow-pop`, padding 8px 16px calc(18px + env(safe-area-inset-bottom)), `--z-sheet`.
- Header: 36×4px handle (`--border-strong`, radius full, centered, `aria-hidden`), title 15px/600, close icon button 30px (44px touch) labelled "Close".
- Sections separated by 1px `--border`, padding 14px 0; section labels 12px/500 `--muted` with 14px icon. Export/delete destructive rows use danger color and require confirmation.
- Behavior: `role="dialog" aria-modal="true" aria-labelledby`; focus moves to close button or first field on open; focus trapped (Tab cycles, Shift+Tab wraps); Esc closes; backdrop click closes; focus returns to the invoking control; background scroll locked; body content behind is `aria-hidden` or inert. Reduced motion removes slide/fade. The mobile "More" sheet and desktop settings dialog share this component with `dialog` positioned centered at ≥760px if needed.

#### Tooltip

- Use only for icon-only controls and compact metadata, never for essential instructions or error text. Visible on hover after 180ms and on `:focus-visible`; hidden on Esc, blur, click, and when a menu is open.
- 12px/550 text, padding 5px 8px, radius 7px, `--tooltip-bg`/`--tooltip-fg`, 1px `--border-strong`, `--shadow-pop`, max-width 18rem. Position 10px right of rail items or 7px below top bar controls.
- Trigger has `aria-label`; tooltip content mirrors the label (no extra hidden instructions). Dismissible with Esc (WCAG 1.4.13). CSS-only `::after` tooltips are acceptable only when the same label is already in `aria-label`; richer tooltips use `role="tooltip"` and `aria-describedby`.

#### Toast and live region

- Toast: bottom center above bottom navigation and safe area (16px margin), `--toast-bg`/`--toast-fg`, 1px `--toast-border`, radius 10px, padding 10px 14px, 12.5px/1.45, `--shadow-pop`, `--z-toast`, max-width `min(92vw, 420px)`. Auto-dismiss after 4s for confirmations; errors persist until dismissed or resolved. Action button inside is optional and uses `--link`-appropriate contrast on toast (use `--toast-fg` underline).
- A persistent visually hidden `role="status" aria-live="polite" aria-atomic="true"` region announces route changes, theme changes, saves, copy actions, hint records, skips, outcome and next interval, and errors (errors also use `role="alert"` inline). Clear then set text after a short tick so repeated messages re-announce.

### 4.10 Loading, empty, and error patterns

| Pattern | Spec | Copy pattern |
| --- | --- | --- |
| Skeleton | Blocks use `--skeleton` with 1.4s shimmer toward `--skeleton-shine`; radius matches target; reduced motion static. Container `aria-busy="true"`; skeletons `aria-hidden="true"`. | Inline visually hidden "Loading source..." |
| Spinner | 14–16px circular border 2px, currentColor, 0.8s linear infinite; respects reduced motion by becoming a static dot. | Button label stays visible. |
| Empty | 42px icon tile, title 16px/600, body 13px/1.55 `--muted`, single primary action. No illustration needed. | "Nothing saved yet. Open the article, select 'at scale,' and ask Tutor why the checks failed." |
| Error banner | `--danger-bg`, `--danger-border`, alert icon `--danger`, radius 10px, padding 9px 11px, title 600 + message 12.5px/1.45. | "Tutor unavailable. Your draft is safe. Nothing was scored." + Retry. |
| Offline / local | Neutral info strip `--info-bg`, `--info-border`, info icon `--info`. | "Saved on this device. Reconnect to send this draft to your AI provider." |
| Destructive confirm | Dialog with plain consequence, Cancel (outline, focused first), Delete/Reset (danger). Never destructive on first click for history deletion. | "Delete all local history? Attempts, drafts, and saved phrases will be removed from this device." |

---

## 5. Responsive layouts

### Breakpoints

| Name | Width | Shell | Sidebar | Navigation | Reader | Dialog / sheet | Page padding |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Small phone | ≤479px | 1 column | Drawer from left edge, `min(86vw, 302px)` | Bottom nav (5 tabs) | Single column, Tutor below article | Bottom sheet, full width, 560px cap | 16–18px |
| Phone | 480–759px | 1 column | Drawer (same) | Bottom nav | Single column | Bottom sheet | 18px |
| Tablet | 760–1023px | Rail 48px + main | Drawer from rail edge (`left: 48px`), 256px | Rail | Single column, Tutor below | Bottom sheet centered | 24–32px |
| Compact desktop | 1024–1199px | Rail + persistent sidebar + main | Persistent | Rail + sidebar | Single column, Tutor below | Sheet centered / dialog | `clamp(24px, 4vw, 52px)` |
| Split desktop | 1200–1439px | Rail + sidebar + main | Persistent | Rail + sidebar | 2-pane: `minmax(0, 1fr) 370px`; independent scroll | Centered dialog | Article `clamp(24px, 4vw, 52px)` |
| Wide | ≥1440px | Same as split | Persistent | Rail + sidebar | Same 2-pane; content widths capped (`--article-w`, `--thread-w`, etc.) | Same | Same |

### Layout rules

- **App shell grid:** `grid-template-columns: var(--rail-w) var(--sidebar-w) minmax(0, 1fr)` with areas `"rail sidebar main"`. Under 1024px, columns become `var(--rail-w) minmax(0, 1fr)` with areas `"rail main"` and the sidebar becomes an overlay drawer. Under 760px, a single column with rows `minmax(0, 1fr) auto` and areas `"main" "bottom"`; the rail hides and bottom navigation appears.
- **Reader split:** at ≥1200px, `.reader-layout { display: grid; grid-template-columns: minmax(0, 1fr) var(--tutor-w); height: 100%; overflow: hidden; }`; article pane and Tutor body scroll independently. Below 1200px, Tutor stacks after the article and the page scrolls normally.
- **Reading measure:** article title `--text-display`, body `--text-reading` at 17px/1.62 on mobile and 17.5px/1.68 desktop, max width `--read-max`. Article padding 34px top desktop, 24px mobile.
- **Content caps:** Home 44rem, Library 46rem, Review 42rem, Feedback 44rem, Insights 48rem. Center inside main with `margin-inline: auto`; never let text span the full width of a wide monitor.
- **Action rows:** flex wrap, gap 8px. Below 760px, primary/outline actions grow to fill (`flex: 1 1 auto`) so tap targets stay large; ghost text links can remain inline. Meta notes wrap below instead of squeezing the primary action.
- **Metrics:** `.metric-grid` two columns ≥760px, one column below. Verdict header stacks vertically under 760px.
- **Composer dock:** sticky bottom of the main column with `--bg`; max width `--thread-w` centered; padding 10px 24px 16px desktop, 8px 14px 12px mobile. In Tutor at ≥1200px it docks to the Tutor column; below 1200px it scrolls with the panel.
- **Drawer:** at 760–1023px, `position: absolute; inset: 0 auto 0 var(--rail-w); width: var(--sidebar-w); transform: translateX(calc(-100% - 56px)); visibility: hidden; transition: transform 200ms var(--ease-standard), visibility 200ms;`. Open sets `transform: translateX(0); visibility: visible; z-index: 50;` with a 44px backdrop. Under 760px, `inset-inline-start: 0`.
- **Top bar:** under 760px hide the workspace chip and keep the sidebar toggle, context title, theme toggle, and More menu. Title truncates with ellipsis; actions never wrap.
- **Safe areas:** root uses `viewport-fit=cover`; bottom navigation and sheet include `env(safe-area-inset-bottom)`; drawer/rail respect `env(safe-area-inset-left)`. Do not place interactive controls under notches.
- **Zoom and reflow:** all layouts must remain usable at 320px CSS width and at 400% zoom on a 1280px viewport without two-dimensional scrolling, except intentional data tables or code blocks. At 200% text size, cards grow vertically; no essential text is clipped or hidden by `overflow: hidden`.
- **PWA install:** standalone display, `theme-color` synced to theme, offline shell uses cached fonts (system, so zero font requests), icons, and tokens. A failed network request never blocks access to saved sources, drafts, or due reasons.

---

## 6. Keyboard behavior and focus management

### Shortcuts

| Key | Scope | Action | Notes |
| --- | --- | --- | --- |
| `Tab` / `Shift+Tab` | Global | Move focus in DOM order | Skip link is first; focus visible on every stop. |
| `Enter` | Composer textarea | Submit draft | Ignored while composing with an IME (`isComposing` or keyCode 229), while busy, or when empty. |
| `Shift+Enter` | Composer textarea | Insert newline | Auto-grows to 180px then scrolls. |
| `Cmd/Ctrl+Enter` | Composer textarea | Submit draft | Fallback for keyboards without easy Enter handling. |
| `Escape` | Overlay open | Close topmost overlay | Sheet, then menu, then drawer; focus returns to trigger. Tooltip dismisses too. |
| `Escape` | Composer focused | Leave composer only inside dismissible Tutor panel on narrow screens | Never clears draft text. |
| `T` | Global, not typing, no overlay open | Toggle dark / light theme | Guard against `input`, `textarea`, `select`, `contenteditable`, modifier keys, and overlays. Announce theme. |
| `ArrowDown` / `ArrowUp` | Menu open | Move to next / previous item | Wrap around. |
| `Home` / `End` | Menu open | First / last item | Standard menu pattern. |
| `Enter` / `Space` | Buttons, phrase, summary, menu item | Activate | Native button and summary behavior. |
| `Tab` | Dialog / sheet / drawer | Cycle within focusable controls | Focus trap; background is inert. |
| `?` | Global, not typing, no overlay | Open keyboard shortcut reference | Optional; if not implemented, omit from menus and docs. The showcase implements it. |

### Focus rules

1. **DOM order equals visual order.** Screen readers and Tab follow rail → sidebar → top bar → main content → composer. Never use positive `tabindex`.
2. **Every interactive element has one clear focus stop.** Card containers are not focusable; their inner buttons and links are.
3. **Route changes:** set `document.title` to `"Screen · Lingora"`, move focus to the screen `h1` (`tabindex="-1"`, no visible ring on programmatic focus unless keyboard navigated), and announce the screen name politely. Do not reset focus to the body.
4. **Overlays:** save the invoker, focus the close button or first meaningful control, trap Tab, restore focus to the invoker on close. If the invoker no longer exists (route changed), focus the destination heading.
5. **Async updates:** after sending a Tutor reply, keep or return focus to the textarea; after feedback submission, focus the verdict title; after saving a phrase, focus the first action in the saved strip and announce the save. Never steal focus for background saves or errors.
6. **Menus:** roving focus using `tabindex="-1"` on items except the active one; opening with ArrowDown focuses first, ArrowUp focuses last; Esc closes and returns focus to the trigger.
7. **Details:** use native `<details>` so Space/Enter toggles and state is exposed. Do not add custom key handlers that break native behavior.
8. **No keyboard traps** except modal dialogs, which are explicitly `aria-modal="true"` and dismissible with Esc. No single-key shortcut fires while typing or with modifiers.

---

## 7. Accessibility requirements

**Target:** WCAG 2.2 Level AA, with selected AAA practices noted below.

| Area | Requirement | Verification |
| --- | --- | --- |
| Contrast | Text 4.5:1, large text 3:1, UI boundaries 3:1, focus 3:1. All values in 3.1 pass. | Contrast table computed live in the showcase; rerun for any token change. |
| Focus visible | 2px `--focus` outline with 2px offset on every focusable control; composer uses container border + halo. | Tab through every demo and screen in both themes. |
| Touch target | 44×44px on coarse pointers; WCAG 2.2 minimum 24×24px is exceeded even on desktop for primary actions. | Check computed hit boxes at `pointer: coarse` (Playwright device profile or device). |
| Color independence | Status dots, tags, verdicts, errors, and chart lines pair color with icon, label, count, or position. | Grayscale screenshot review. |
| Semantics | One `h1` per screen; landmarks (`header`, `nav`, `main`, `aside`); buttons vs links; labelled fields; `aria-current` on navigation; `aria-pressed` on phrase and segmented controls; `aria-expanded`/`aria-controls` on menus and drawer toggles. | Accessibility tree snapshot; no empty buttons or unlabelled inputs. |
| Live announcements | One polite `role="status"` region; inline errors use `role="alert"`; no keystroke-by-keystroke announcements. | Trigger save, hint, skip, failure, outcome, theme, and copy; confirm announcements. |
| Dialogs and menus | `role="dialog" aria-modal="true" aria-labelledby`; focus trap; Esc closes; focus returns; menu arrow-key support. | Keyboard-only walkthrough and focus assertions. |
| Motion | `prefers-reduced-motion: reduce` collapses all transitions and animations to 0.001ms and disables smooth scroll; no auto-playing media; no flashing above 3Hz. | Emulate reduced motion and confirm drawer/sheet snap and skeleton stop shimmering. |
| Zoom and text | 200% text resize and 400% zoom at 1280px reflow to one column with no clipped text or horizontal page scroll at 320px. | Viewport tests at 320, 390, 760, 1024, 1200, 1440. |
| Language | `<html lang="en">`; every Chinese help block `lang="zh-CN"`. | DOM inspection. |
| Forms | Visible labels or explicit accessible names; descriptions via `aria-describedby`; errors near fields with recovery; drafts never time out; paste into composer allowed. | Keyboard and screen-reader review. |
| Pointer gestures | No multipoint or path gestures; drag is never required; no hover-only controls; tooltips appear on focus. | Pointer audit. |
| Cognition | Plain copy, one primary action per screen, no countdown timers, no surprise XP loss, no streak shaming; destructive actions confirm. | Copy review against section 2. |
| Privacy and trust | Before remote AI requests, show provider name and excerpt scope. Local-only data is labelled. Offer export/delete in Settings with confirmation. | Check disclosure sheet and failure copy. |
| Charts | Direct labels and a numeric/table equivalent; 3:1 graphical contrast against adjacent colors; no color-only series. | Inspect figure card and Insights. |
| Forced colors | Use system `Canvas`/`CanvasText` outlines in `forced-colors: active`; do not rely on background images alone for state. | Emulate forced-colors in Chromium. |

### Release-blocking accessibility checks

- [ ] Every screen has a single `h1` and starts focus there after route change.
- [ ] Keyboard-only path completes the full loop: open article → select phrase → save → simulate due → hint or write → submit → feedback → insights.
- [ ] Request failure preserves the draft, changes no due date, and records no attempt or XP.
- [ ] During recall, the DOM contains no target phrase, article title, source sentence, or prior chat.
- [ ] Valid paraphrase is presented as neutral inconclusive evidence with no danger styling.
- [ ] Light and dark contrast tables pass; no violet hue is present in computed colors.
- [ ] 320px reflow, 200% text, reduced motion, and coarse-pointer 44px targets pass.

---

## 8. Content, trust, and privacy patterns

| Surface | Must show | Timing |
| --- | --- | --- |
| Source capture | Saved sentence, source title, position, meaning, editable before save. | Before saving. |
| Discuss | Selection quote, plain-English meaning, optional simpler example and Chinese help, natural rephrase marked as suggestion, dismiss action. | During and after capture. |
| Home due card | Task size ("About 1 minute"), "New situation", hidden-source note, resume state (Draft saved, Hint recorded). | Before opening review. |
| Review | Scenario and question, Hint (recorded), Skip, draft status, shortcut hint, "New situation". No target phrase or source. | Before and during recall. |
| Feedback | Verdict, why, first draft unchanged, source sentence now visible, optional model phrase, Chinese explanation, next date and reason, XP once. | After submission. |
| Insights | Independent fraction, offer coverage, separate counts (independent, assisted, inconclusive, skipped, failed), explicit insufficient-evidence state, XP separate. | Anytime. |
| AI boundary | Named provider, excerpt to send, local data note, cancel/allow choices; sync and remote AI explained separately. | Before first remote request and inspectable later. |
| History | Local attempts, drafts, hints, saved phrases, provider requests; delete individual item or all data with confirmation; optional export. | Anytime in Settings. |

**Profile and settings:** CEFR self-ratings are labelled as self-ratings and never overwrite evidence. Correction style defaults to natural rephrasing and can vary by activity (discussion, focused practice, writing review). Tutor mode and personality changes never alter scoring rules or the hidden-source rule.

---

## 9. Findings, prototype changes, and open decisions

### What the audit and prototype review found

1. **The Amp reference is a system, not a theme.** Its accessible CSS confirms 48px icon rail, 256px sidebar, 13px base UI, 4px spacing, system sans plus Berkeley Mono, ink-on-canvas primary buttons, and separate blue link, green success, amber warning, and red destructive families. Lingora's prototype already matches this geometry; v1.0 codifies it.
2. **The prototype's light palette had five contrast gaps.** `--faint` (`#6f7a70`) measured 4.35:1 on bg, 4.19:1 on surface, and 3.82:1 on surface-2. `--success` (`#2f8052`) measured 4.14:1 on surface-2 and 4.10:1 on its tint. `--warning` (`#936710`) measured 4.28:1 on surface-2 and 4.23:1 on its tint. `--danger` (`#b83f39`) measured 4.47:1 on its tint. `--link` (`#286bbd`) measured 4.39:1 on an info tint. All light values were adjusted; the dark palette needed only a slightly lighter `--faint` (`#8a968f`) and improved disabled tokens.
3. **Control boundaries were decorative, not operable.** The prototype's composer border measured 1.39:1 in light and 1.6:1 in dark, below the 3:1 non-text minimum. v1.0 adds `--border-control` (3.28:1 or better) and applies it to inputs, the composer, selects, and secondary buttons. Card and divider borders stay subtle.
4. **Micro type and touch targets were below target.** Meta text dropped to 10.5px; touch heights were 36–42px. v1.0 floors text at 12px and lifts every coarse-pointer interactive control to 44px.
5. **Some states were missing from the prototype.** Loading buttons, skeletons, offline notice, success/error toasts, empty/insufficient-evidence metric states, forced-colors focus, and a keyboard reference were undefined. v1.0 specifies them and demonstrates them in the showcase.
6. **Prototype strengths are preserved:** hidden source during recall, hint recording, draft preservation on failure, explainable next dates, neutral paraphrase handling, separate XP, and the Amp-style split reader at ≥1200px.
7. **Navigation covers four destinations in the prototype, while the PRD describes seven areas.** Tutor is contextual, Knowledge is reached through Library/More/saved items, and Practice is reached through review and Tutor discussion in Milestone 1. The icon set covers all seven so the full workspace can add destinations without a visual redesign.

### Deliberate changes from the prototype

| Item | Prototype | Design System v1.0 |
| --- | --- | --- |
| Light `--faint` | `#6f7a70` (3.82–4.35:1) | `#5f6a61` (4.82–5.49:1) |
| Light `--success` | `#2f8052` (4.10–4.54:1) | `#256b44` (5.32–6.25:1) |
| Light `--warning` | `#936710` (4.13–4.69:1) | `#7d590c` (5.24–6.17:1) |
| Light `--danger` | `#b83f39` (4.47:1 on tint) | `#b23b35` (4.92–5.72:1) |
| Light `--link` / `--focus` | `#286bbd` (4.39:1 on info tint) | `#2365b6` (4.88–5.66:1) |
| Dark `--faint` | `#7e8a83` (3.97:1 on bubble) | `#8a968f` (4.64:1 on bubble, 5.43:1 on surface-2) |
| Control border | `--border-strong` / alpha .15–.16 (1.4–2.1:1) | `--border-control` (3.28–3.76:1) |
| Disabled send | 2.1:1 light, 3.3:1 dark | `--disabled-bg/fg` (5.08:1 light, 4.97:1 dark) |
| Meta type | 10.5–11.5px | 12px floor |
| Touch controls | 36–42px | 44px minimum |
| Status vocabulary | Mixed labels (independent, other, help) | Fixed: independent use, valid paraphrase, assisted use, recall inconclusive, skipped, request failed |
| Extra states | Mostly absent | Loading, skeleton, offline, toast, insufficient evidence, forced colors, shortcut reference |

### Open decisions

1. **Navigation for the full seven-area workspace.** Keep Milestone 1's four rail destinations (Home, Library, Review, Insights) with Tutor contextual and Knowledge in Library/More, then add Practice and Knowledge to the rail when their milestones ship (recommended). Alternative: expose all seven destinations now. Adding two 36px items fits the rail without changing layout.
2. **First-run theme.** Follow `prefers-color-scheme` with dark fallback and let manual choice persist (recommended for PWA), or always start in dark like the prototype and showcase? Recommendation: follow system, dark fallback.
3. **Mobile Return key in the composer.** Keep Enter = submit everywhere with `enterkeyhint="send"` (prototype behavior, recommended for Milestone 1), or make Return insert a newline on virtual keyboards and require the send button. Revisit after diary testing on a phone.
4. **Mono typeface licensing.** Use system mono fallbacks now; adopt Berkeley Mono (the Amp reference) only if a web/desktop license is purchased and the PWA can cache it offline. System sans remains the UI face either way.
5. **Accent role.** Keep blue for interactive/due/selection and green for success/XP (recommended, matches prototype and preserves distinct meanings), or shift interactive accent to Amp's mint green. If changed, re-run contrast checks and update selection/focus tokens together.
6. **XP visibility in Milestone 1.** Show the small completion XP pill ("participation only", recommended) without streaks or leaderboards, or defer all XP UI until the game layer ships. The engine must award XP once either way.
7. **Unprototyped full-workspace screens.** Practice sessions, Knowledge detail/graph, import/capture flow, Settings/privacy disclosure, and onboarding need screen-level compositions built from these primitives before Milestones 2–3. Recommended next design pass: capture and import, AI provider disclosure, and a Practice session.
8. **Tooltip input parity.** The prototype renders tooltips with CSS `::after` and shows them on focus-visible. Keep that for icon-only controls whose `aria-label` mirrors the tooltip, and use real `role="tooltip"` elements for multi-line or interactive hints. If the team wants zero CSS-generated content, standardize on the JS tooltip for all controls.

---

## 10. Implementation checklist

- [ ] Copy the token blocks from 3.1 into `tokens.css`; load before component styles; set `data-theme` and `theme-color` before first paint.
- [ ] Add `:focus-visible`, forced-colors, reduced-motion, and coarse-pointer blocks globally.
- [ ] Ship the icon sprite with the 39 symbols listed in 3.4; use `<svg aria-hidden="true"><use href="#i-name"/></svg>`.
- [ ] Build primitives: Button, IconButton, ChipButton, SendButton, SegmentedControl, Field, Tag, Dot, XP, Keycap, Card variants, Composer, Details, Menu, Sheet, Tooltip, Toast, Skeleton, EmptyState.
- [ ] Build shell: Rail, Sidebar, Topbar, BottomNav, Drawer, Reader split, Tutor panel, Review, Feedback, Insights.
- [ ] Verify contrast, keyboard trail, focus restoration, hidden-source DOM, draft preservation on failure, 320px reflow, 200% text, reduced motion, and coarse-pointer 44px targets.
- [ ] Check computed colors across every screen for excluded violet hues before release.

**Version history**

- **1.0** (24 December 2026): first complete design system derived from PRD v1.0, Competitive Analysis, Learning Methodology, the Amp redesign prototype, and the live Amp Code CSS audit. Interactive showcase published alongside as an Amp pages artifact. Verified with live contrast checks (32/32 pass), axe-core (0 violations in dark, light, and open dialog), coarse-pointer 44px target checks, reduced-motion checks, and a sandboxed-iframe run without storage access.
