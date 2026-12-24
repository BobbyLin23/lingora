<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

const { theme, isDark, toggleLabel, toggleTheme, setTheme } = useTheme()

const loading = ref(false)
let loadTimer: ReturnType<typeof setTimeout> | undefined

function simulateLoad() {
  if (loading.value) return
  loading.value = true
  announce('Loading. Button disabled to prevent duplicate submission.')
  loadTimer = setTimeout(() => {
    loading.value = false
    announce('Loading finished. Button ready.')
  }, 1000)
}

const tutorMode = ref('answer')
const modeOptions = [
  { value: 'answer', label: 'Answer' },
  { value: 'suggest', label: 'Suggest' },
  { value: 'coach', label: 'Coach' },
]
const modeStatus = computed(() => {
  if (tutorMode.value === 'suggest') return 'Suggest. Tutor offers a next step without taking over.'
  if (tutorMode.value === 'coach') return 'Coach. Tutor waits, cues, and asks you to revise.'
  return 'Answer on request. Corrections stay as natural rephrasing.'
})

function setMode(value: string) {
  tutorMode.value = value
  const option = modeOptions.find((item) => item.value === value)
  if (option) announce(`Tutor mode: ${option.label}.`)
}

const appearanceOptions = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

function setAppearance(value: string) {
  if ((value === 'dark' || value === 'light') && value !== theme.value) {
    setTheme(value)
  }
}

const search = ref('')
const correctionStyle = ref('natural')
const styleOptions = [
  { value: 'natural', label: 'Natural rephrasing' },
  { value: 'gentle', label: 'Gentle prompt first' },
  { value: 'explicit', label: 'Explicit explanation' },
]
const url = ref('example')
const urlError = computed(() => {
  if (!/^https:\/\/[^\s.]+\.[^\s]+/.test(url.value.trim())) {
    return 'Enter a complete https:// URL.'
  }
  return undefined
})

const hintChipPressed = ref(false)
function toggleHintChip() {
  hintChipPressed.value = !hintChipPressed.value
  announce(
    hintChipPressed.value ? 'Hint recorded. This attempt is now assisted.' : 'Hint demo reset.',
  )
}

const phrasePressed = ref(false)
function togglePhrase() {
  phrasePressed.value = !phrasePressed.value
  announce(phrasePressed.value ? 'Tutor opened for at scale.' : 'Phrase selection cleared.')
}

const draft = ref('')
const hintUsed = ref(false)
const composerBusy = ref(false)
const composerError = ref<string | null>(null)
const forceFailure = ref(false)
let submitTimer: ReturnType<typeof setTimeout> | undefined

function onHint() {
  if (hintUsed.value) return
  hintUsed.value = true
  announce('Hint recorded. This attempt is now assisted.')
}

function submitDraft() {
  if (composerBusy.value) return
  if (forceFailure.value) {
    composerError.value = 'Tutor unavailable. Your draft is safe. Nothing was scored.'
    announce('Tutor unavailable. Your draft is safe. Nothing was scored.')
    return
  }
  composerError.value = null
  composerBusy.value = true
  announce('Sending draft.')
  submitTimer = setTimeout(() => {
    composerBusy.value = false
    draft.value = ''
    announce('Draft submitted.')
  }, 700)
}

function skipDraft() {
  announce('Review skipped. Draft kept; review stays due.')
}

const menuItems = computed(() => [
  {
    key: 'theme',
    label: toggleLabel.value,
    icon: isDark.value ? 'sun' : 'moon',
    keycap: 'T',
  },
  { key: 'saved', label: 'Open saved phrase', icon: 'bookmark' },
  { key: 'replay', label: 'Replay due review', icon: 'replay' },
  {
    key: 'reset',
    label: 'Reset demo data',
    icon: 'trash',
    danger: true,
    separatorBefore: true,
  },
])

function onMenuSelect(item: { key: string }) {
  if (item.key === 'theme') {
    toggleTheme()
    return
  }
  if (item.key === 'saved') {
    showToast('Opening saved phrase “at scale” in its article.')
    return
  }
  if (item.key === 'replay') {
    showToast('Replay restores today’s due review. No extra XP.')
    return
  }
  if (item.key === 'reset') {
    dialogOpen.value = true
  }
}

const sheetOpen = ref(false)
const dialogOpen = ref(false)

const toastOpen = ref(false)
const toastMessage = ref('')
const toastTone = ref<'info' | 'error'>('info')
const toastActionLabel = ref<string | undefined>(undefined)

function showToast(
  message: string,
  options: { tone?: 'info' | 'error'; actionLabel?: string } = {},
) {
  toastOpen.value = false
  toastMessage.value = message
  toastTone.value = options.tone ?? 'info'
  toastActionLabel.value = options.actionLabel
  announce(message)
  nextTick(() => {
    toastOpen.value = true
  })
}

function showErrorToast() {
  showToast('Tutor unavailable. Your draft is safe. Nothing was scored.', {
    tone: 'error',
    actionLabel: 'Retry',
  })
}

function onToastAction() {
  toastOpen.value = false
  announce('Retry requested. Draft kept; no due-date change.')
}

function openSettingsFromSheet() {
  sheetOpen.value = false
  showToast('Settings opened.')
}

function exportFromSheet() {
  sheetOpen.value = false
  showToast('Export prepared.')
}

function openDeleteFromSheet() {
  sheetOpen.value = false
  dialogOpen.value = true
}

function confirmDelete() {
  dialogOpen.value = false
  showToast('Demo only. No local history was deleted.')
}

onBeforeUnmount(() => {
  if (loadTimer) clearTimeout(loadTimer)
  if (submitTimer) clearTimeout(submitTimer)
})
</script>

<template>
  <div class="min-h-dvh bg-bg text-text">
    <a class="skip-link" href="#main">Skip to main content</a>
    <main id="main" class="mx-auto max-w-[960px] space-y-10 px-5 py-10 sm:px-8">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0">
          <p class="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
            <UiBrandMark :size="18" />
            Lingora Design System v1.0
          </p>
          <h1
            class="text-[clamp(1.75rem,3.2vw,2.25rem)] font-[650] leading-[1.16] tracking-[-0.035em]"
          >
            Accessible tokens and UI primitives
          </h1>
          <p class="mt-3 max-w-2xl text-[14.5px] leading-[1.6] text-muted">
            Theme tokens, Reka UI primitives, and the shared states used by every screen. Use the
            theme button or press <UiKeycap>T</UiKeycap> outside a field to switch themes.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <span
            data-testid="theme-indicator"
            class="rounded-sm border border-border bg-card px-2 py-1 text-xs font-medium text-muted"
          >
            {{ theme }} theme
          </span>
          <UiTooltip :text="toggleLabel" side="bottom">
            <template #trigger>
              <UiIconButton
                :label="toggleLabel"
                :icon="isDark ? 'sun' : 'moon'"
                data-testid="theme-toggle"
                @click="toggleTheme"
              />
            </template>
          </UiTooltip>
        </div>
      </header>

      <section aria-labelledby="buttons-title" class="space-y-4">
        <h2 id="buttons-title" class="text-lg font-semibold tracking-[-0.018em]">
          Buttons and controls
        </h2>
        <div class="grid gap-4 md:grid-cols-2">
          <UiCard class="space-y-4">
            <div>
              <h3 class="text-[15px] font-semibold">Buttons</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                Ink primary, control-bordered outline, quiet ghost, tinted danger. Medium is 32px
                desktop and 44px on touch.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <UiButton variant="primary" @click="showToast('Primary action activated.')"
                >Primary</UiButton
              >
              <UiButton variant="outline" @click="showToast('Outline action activated.')"
                >Outline</UiButton
              >
              <UiButton variant="ghost" @click="showToast('Ghost action activated.')"
                >Ghost</UiButton
              >
              <UiButton variant="danger" @click="showToast('Danger action needs confirmation.')"
                >Danger</UiButton
              >
              <UiButton variant="primary" disabled>Disabled</UiButton>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <UiButton size="sm" @click="showToast('Small button activated.')"
                >Small · 28px</UiButton
              >
              <UiButton @click="showToast('Medium button activated.')">Medium · 32px</UiButton>
              <UiButton size="lg" @click="showToast('Large button activated.')"
                >Large · 36px</UiButton
              >
              <UiButton variant="outline" size="sm" :loading="loading" @click="simulateLoad">
                {{ loading ? 'Loading…' : 'Try loading' }}
              </UiButton>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <UiIconButton label="Lock" icon="lock" @click="showToast('Icon button activated.')" />
              <UiChipButton icon="lightbulb" :pressed="hintChipPressed" @click="toggleHintChip">
                {{ hintChipPressed ? 'Hint used' : 'Hint' }}
              </UiChipButton>
              <UiChipButton icon="pen" @click="showToast('Use example activated.')">
                Use example
              </UiChipButton>
              <UiSendButton label="Send disabled" disabled />
              <UiSendButton label="Send enabled" @click="showToast('Send activated.')" />
            </div>
          </UiCard>

          <UiCard class="space-y-4">
            <div>
              <h3 class="text-[15px] font-semibold">Segmented controls and tags</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                Every segment is a tab stop with <code>aria-pressed</code>. Status dots always sit
                beside a label.
              </p>
            </div>
            <UiSegmentedControl
              :model-value="tutorMode"
              label="Tutor mode"
              :options="modeOptions"
              class="w-full"
              @update:model-value="setMode"
            />
            <p class="text-xs text-muted">{{ modeStatus }}</p>
            <UiSegmentedControl
              :model-value="theme"
              label="Appearance"
              :options="appearanceOptions"
              class="w-full"
              @update:model-value="setAppearance"
            />
            <div class="flex flex-wrap items-center gap-2">
              <UiTag icon="check">Completed</UiTag>
              <UiTag tone="warn" icon="lightbulb">Hint recorded</UiTag>
              <UiTag tone="info">1 due</UiTag>
              <UiTag tone="ok">Phrase saved</UiTag>
              <UiXpPill>10 XP · participation only</UiXpPill>
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <UiDot status="due" />Due
              </span>
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <UiDot status="done" />Done
              </span>
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <UiDot status="wait" />Scheduled
              </span>
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <UiDot status="read" />Read
              </span>
            </div>
          </UiCard>

          <UiCard class="space-y-4 md:col-span-2">
            <div>
              <h3 class="text-[15px] font-semibold">Inputs and selects</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                Control borders meet 3:1. Focus adds a blue border and 3px halo.
              </p>
            </div>
            <div class="grid gap-3 md:grid-cols-2">
              <UiField
                v-model="search"
                label="Search saved phrases"
                type="search"
                placeholder="Search by word or meaning"
                help="Searches saved phrases, sources, and Tutor notes."
                autocomplete="off"
              />
              <UiField
                v-model="correctionStyle"
                label="Correction style"
                type="select"
                :options="styleOptions"
                help="Natural rephrasing is the default for discussion and writing review."
              />
              <UiField
                v-model="url"
                label="Import source URL"
                type="url"
                :error="urlError"
                placeholder="https://example.com/article"
              />
              <UiField
                v-model="correctionStyle"
                label="Mobile review reminders"
                type="select"
                :options="[{ value: 'off', label: 'Off · opt-in after Milestone 1' }]"
                help="Disabled uses readable disabled tokens, not opacity alone."
                disabled
              />
            </div>
          </UiCard>
        </div>
      </section>

      <section aria-labelledby="content-title" class="space-y-4">
        <h2 id="content-title" class="text-lg font-semibold tracking-[-0.018em]">
          Phrase, cards, and states
        </h2>
        <div class="grid gap-4 md:grid-cols-2">
          <UiCard class="space-y-3">
            <h3 class="text-[15px] font-semibold">Selectable phrase and disclosure</h3>
            <p class="text-[13.5px] leading-[1.6] text-muted">
              Manual checks worked for our prototype, but they broke down
              <UiPhrase :pressed="phrasePressed" @click="togglePhrase">at scale</UiPhrase>.
            </p>
            <UiDisclosure summary="Simpler example">
              <p>
                One cook can make ten meals. Feeding a whole city takes a kitchen that works at
                scale.
              </p>
            </UiDisclosure>
            <UiDisclosure summary="中文解释" lang="zh-CN">
              <p>大规模地。这里指用户数量变多后，人工检查就应付不过来了。</p>
            </UiDisclosure>
          </UiCard>

          <UiCard variant="task" due class="space-y-3">
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <UiDot status="due" />Due
              </span>
              <span class="ml-auto text-xs text-muted">About 1 minute</span>
            </div>
            <h3>One writing review is ready</h3>
            <p>A new situation is ready. Source and past notes stay hidden until you submit.</p>
            <div class="flex flex-wrap items-center gap-2">
              <UiButton variant="primary" @click="showToast('Review opened.')"
                >Start review</UiButton
              >
              <UiButton variant="outline">Resume reading</UiButton>
            </div>
          </UiCard>

          <UiCard variant="source" class="flex items-start gap-[13px]">
            <UiIconTile icon="file" />
            <div class="min-w-0 flex-1">
              <h3>When manual checks break down</h3>
              <p class="!mb-2 flex flex-wrap items-center gap-1.5 !text-xs !text-muted">
                <span>Engineering notes</span>
                <span aria-hidden="true">·</span>
                <span>1 min read</span>
                <UiTag icon="bookmark-check">Phrase saved</UiTag>
              </p>
              <p>How a small team notices which checks break first as readership grows.</p>
              <UiButton variant="outline" @click="showToast('Article opened.')"
                >Open article</UiButton
              >
            </div>
          </UiCard>

          <UiCard id="saved" variant="saved">
            <div class="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
              <UiIcon name="bookmark" size="sm" />
              <span>Saved phrase</span>
              <span aria-hidden="true">·</span>
              <span>Engineering notes</span>
            </div>
            <h3>at scale</h3>
            <p class="mb-3 text-[13.5px] leading-[1.58] text-text-soft">
              Manual checks worked for our prototype, but they broke down <mark>at scale</mark>.
            </p>
            <p
              class="mb-3 border-l-2 border-border-strong pl-3 text-[13px] leading-[1.55] text-muted"
            >
              When something happens in large numbers. A method that works for ten people might fail
              for a million.
            </p>
            <div class="flex flex-wrap gap-2">
              <UiButton variant="outline" size="sm">Review phrase</UiButton>
              <UiButton variant="ghost" size="sm">Open source</UiButton>
            </div>
          </UiCard>

          <UiCard variant="quote">
            <div class="mb-2 flex items-center gap-1.5 text-xs text-muted">
              <UiIcon name="file" size="xs" />
              <span>Selected passage · Engineering notes</span>
            </div>
            <p class="mb-1 text-base font-semibold tracking-[-0.012em]">at scale</p>
            <p class="text-[13.5px] leading-[1.56] text-text-soft">
              Manual checks worked for our prototype, but they broke down <mark>at scale</mark>.
            </p>
          </UiCard>

          <UiCard variant="locked" class="mx-auto w-full">
            <UiIconTile icon="lock" size="lg" class="!mx-auto !mb-3" />
            <h3>Source hidden during review</h3>
            <p>Source, phrase, and prior notes return after you submit this review.</p>
            <UiButton variant="primary" @click="showToast('Back to review.')"
              >Back to review</UiButton
            >
          </UiCard>

          <UiCard variant="metric">
            <p class="mb-2.5 text-xs font-medium text-muted">Independent use</p>
            <p class="mb-1.5 text-[27px] font-[650] leading-[1.1] tracking-[-0.032em] tabular-nums">
              4 of 7
            </p>
            <p class="text-xs leading-[1.45] text-muted">Independent uses ÷ assessable attempts.</p>
          </UiCard>

          <UiCard variant="metric">
            <p class="mb-2.5 text-xs font-medium text-muted">Independent use</p>
            <p class="mb-1.5 text-[27px] font-[650] leading-[1.1] tracking-[-0.032em] tabular-nums">
              No score
            </p>
            <p class="text-xs leading-[1.45] text-muted">
              Complete an assessable review to see evidence.
            </p>
          </UiCard>

          <UiCard variant="next-review" class="flex items-start gap-3">
            <UiIconTile icon="calendar" size="sm" />
            <div>
              <h4>Tomorrow · Day 3</h4>
              <p>Try again tomorrow without a hint while the idea is fresh.</p>
            </div>
          </UiCard>

          <UiCard variant="compare" class="md:col-span-2">
            <div class="ui-card__row">
              <div class="ui-card__label">
                <span>Your answer</span>
                <UiTag>No hint</UiTag>
              </div>
              <p class="ui-card__text">Handwritten notes won’t work at scale.</p>
            </div>
            <div class="ui-card__row">
              <div class="ui-card__label">
                <UiIcon name="file" size="xs" />
                <span>Source sentence · Engineering notes</span>
              </div>
              <p class="ui-card__text">
                Manual checks worked for our prototype, but they broke down <mark>at scale</mark>.
              </p>
            </div>
          </UiCard>

          <UiLockedNote class="md:col-span-2">
            <b>Nothing saved yet.</b>
            Open the article, select a phrase, and ask Tutor why the checks failed.
          </UiLockedNote>
        </div>
      </section>

      <section aria-labelledby="overlays-title" class="space-y-4">
        <h2 id="overlays-title" class="text-lg font-semibold tracking-[-0.018em]">
          Overlays, composer, and feedback
        </h2>
        <div class="grid gap-4 md:grid-cols-2">
          <UiCard class="space-y-4">
            <div>
              <h3 class="text-[15px] font-semibold">Menu and tooltip</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                The More button opens an anchored menu. Arrow keys move, Home and End jump, and Esc
                closes and returns focus.
              </p>
            </div>
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <UiTooltip text="Saved and settings" side="bottom">
                  <template #trigger>
                    <UiIconButton label="Saved and settings" icon="lock" />
                  </template>
                </UiTooltip>
                <span class="text-xs text-muted">Hover or focus the lock for its tooltip.</span>
              </div>
              <UiMenu :items="menuItems" label="More actions" @select="onMenuSelect" />
            </div>
          </UiCard>

          <UiCard class="space-y-4">
            <div>
              <h3 class="text-[15px] font-semibold">Sheet and dialog</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                Modal surfaces trap focus, close with Esc or the backdrop, and return focus to the
                control that opened them.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <UiButton variant="primary" data-testid="open-sheet" @click="sheetOpen = true">
                Open More sheet
                <template #icon><UiIcon name="arrow-right" /></template>
              </UiButton>
              <UiButton variant="outline" data-testid="open-dialog" @click="dialogOpen = true">
                Delete local history
              </UiButton>
            </div>
          </UiCard>

          <UiCard class="space-y-4 md:col-span-2">
            <div>
              <h3 class="text-[15px] font-semibold">Composer</h3>
              <p class="mt-1 text-[13px] leading-[1.55] text-muted">
                Auto-grow, IME-safe Enter submit, draft kept on failure, hint recorded before the
                attempt.
              </p>
            </div>
            <label class="flex items-center gap-2 text-xs text-muted">
              <input v-model="forceFailure" type="checkbox" class="accent-[var(--focus)]" />
              Force request failure on submit
            </label>
            <UiComposer
              v-model="draft"
              label="Your advice"
              send-label="Get feedback"
              skip-label="Skip for now"
              :busy="composerBusy"
              :error="composerError"
              :hint-used="hintUsed"
              @submit="submitDraft"
              @hint="onHint"
              @skip="skipDraft"
            >
              <template #above>
                <div v-if="hintUsed" class="hint-card">
                  <UiIcon name="lightbulb" />
                  <div>
                    <b>Hint used · Assisted attempt</b>
                    Try a two-word expression beginning with “a” and “s” that describes operating in
                    large numbers.
                  </div>
                </div>
              </template>
            </UiComposer>
          </UiCard>

          <UiCard class="space-y-4">
            <h3 class="text-[15px] font-semibold">Loading, empty, and live states</h3>
            <UiSkeleton label="Loading source…">
              <div class="flex items-center gap-2.5">
                <span class="ui-skeleton__block size-9 rounded-[10px]" />
                <div class="flex flex-1 flex-col gap-1.5">
                  <span class="ui-skeleton__block h-[11px] w-3/5" />
                  <span class="ui-skeleton__block h-2.5 w-11/12" />
                  <span class="ui-skeleton__block h-2.5 w-2/5" />
                </div>
              </div>
            </UiSkeleton>
            <div class="space-y-2">
              <UiBanner tone="danger"
                ><b>Tutor unavailable.</b> Your draft is safe. Nothing was scored.</UiBanner
              >
              <UiBanner tone="info">
                Saved on this device. Reconnect to send this draft to your AI provider.
              </UiBanner>
            </div>
            <div class="flex flex-wrap gap-2">
              <UiButton
                variant="outline"
                size="sm"
                data-testid="show-toast"
                @click="showToast('Review skipped. Draft kept; review stays due.')"
              >
                Show toast
              </UiButton>
              <UiButton variant="ghost" size="sm" @click="showErrorToast"
                >Show error toast</UiButton
              >
            </div>
          </UiCard>

          <UiCard class="md:col-span-1">
            <UiEmptyState
              icon="bookmark"
              title="Nothing saved yet"
              body="Open the article, select “at scale,” and ask Tutor why the checks failed."
            >
              <UiButton variant="primary">Open article</UiButton>
            </UiEmptyState>
          </UiCard>

          <UiCard class="space-y-3">
            <h3 class="text-[15px] font-semibold">Contrast checks</h3>
            <p class="text-[13px] leading-[1.55] text-muted">
              Text tokens pass 4.5:1 and control borders pass 3:1 in both themes. No violet hue is
              present in any computed color.
            </p>
            <div class="grid grid-cols-2 gap-2 text-xs text-muted">
              <div class="rounded-md border border-border bg-card p-2">
                <span class="block font-medium text-text">--text</span>
                #f6fff5 / #0b0d0b
              </div>
              <div class="rounded-md border border-border bg-card p-2">
                <span class="block font-medium text-text">--focus</span>
                #8ab8f4 / #2365b6
              </div>
              <div class="rounded-md border border-border bg-card p-2">
                <span class="block font-medium text-text">--success</span>
                #54b879 / #256b44
              </div>
              <div class="rounded-md border border-border bg-card p-2">
                <span class="block font-medium text-text">--danger</span>
                #e0837d / #b23b35
              </div>
            </div>
          </UiCard>
        </div>
      </section>
    </main>

    <UiSheet v-model:open="sheetOpen" title="More" description="Workspace actions and preferences.">
      <div class="sheet-section">
        <p class="sheet-label"><UiIcon name="sun" size="sm" />Appearance</p>
        <UiSegmentedControl
          :model-value="theme"
          label="Appearance"
          :options="appearanceOptions"
          class="w-full"
          @update:model-value="setAppearance"
        />
      </div>
      <div class="sheet-section">
        <p class="sheet-label"><UiIcon name="settings" size="sm" />Workspace</p>
        <div class="flex flex-col gap-1">
          <button type="button" class="sheet-row" @click="openSettingsFromSheet">
            <UiIcon name="settings" />
            <span>Settings</span>
          </button>
          <button type="button" class="sheet-row" @click="exportFromSheet">
            <UiIcon name="upload" />
            <span>Export local data</span>
          </button>
          <button type="button" class="sheet-row is-danger" @click="openDeleteFromSheet">
            <UiIcon name="trash" />
            <span>Delete all local history</span>
          </button>
        </div>
      </div>
    </UiSheet>

    <UiSheet
      v-model:open="dialogOpen"
      title="Delete all local history?"
      description="Attempts, drafts, and saved phrases will be removed from this device."
      dialog
      initial-focus="[data-initial-focus]"
    >
      <p class="mb-3 text-[13.5px] leading-[1.55] text-text-soft">
        This action cannot be undone. Export a copy first if you want to keep your history.
      </p>
      <div class="flex flex-wrap gap-2">
        <UiButton variant="outline" data-initial-focus @click="dialogOpen = false">
          Cancel
        </UiButton>
        <UiButton variant="danger" @click="confirmDelete">Delete history</UiButton>
      </div>
    </UiSheet>

    <UiToast
      v-model:open="toastOpen"
      :message="toastMessage"
      :tone="toastTone"
      :action-label="toastActionLabel"
      @action="onToastAction"
    />
  </div>
</template>

<style scoped>
.skip-link {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 200;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border-control);
  font-size: 13px;
  font-weight: 550;
  transform: translateY(-200%);
}

.skip-link:focus-visible {
  transform: none;
}

.hint-card {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin: 0 0 12px;
  padding: 11px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--card);
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.hint-card :deep(.ui-icon) {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  color: var(--warning);
}

.hint-card :deep(b) {
  display: block;
  margin-bottom: 2px;
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
}

.sheet-section {
  padding: 14px 0;
  border-bottom: 1px solid var(--border);
}

.sheet-section:last-child {
  border-bottom: 0;
}

.sheet-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 9px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.sheet-row {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: var(--control-h-lg);
  padding: 6px 8px;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text);
  font-size: 13px;
  text-align: left;
}

.sheet-row :deep(.ui-icon) {
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.sheet-row.is-danger,
.sheet-row.is-danger :deep(.ui-icon) {
  color: var(--danger);
}

@media (hover: hover) and (pointer: fine) {
  .sheet-row:hover {
    background: var(--hover);
  }
}

@media (pointer: coarse) {
  .sheet-row {
    min-height: var(--row-h-touch);
  }
}
</style>
