<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

type Destination = 'home' | 'library' | 'review' | 'insights'

const destination = ref<Destination>('library')
const phraseSelected = ref(false)
const phraseSaved = ref(false)
const tutorRef = ref<HTMLElement | null>(null)
const savedActionsRef = ref<HTMLElement | null>(null)

const destinationMeta: Record<Destination, { label: string; icon: string; body?: string }> = {
  home: {
    label: 'Home',
    icon: 'home',
    body: 'The next due task and resume-reading entry will appear here in a later Milestone 1 issue.',
  },
  library: { label: 'Library', icon: 'library' },
  review: {
    label: 'Review',
    icon: 'review',
    body: 'Delayed writing review will appear here in a later Milestone 1 issue.',
  },
  insights: {
    label: 'Insights',
    icon: 'chart',
    body: 'Progress and evidence insights will appear here in a later Milestone 1 issue.',
  },
}

const contextTitle = computed(() =>
  destination.value === 'library'
    ? 'When manual checks break down'
    : destinationMeta[destination.value].label,
)
const contextIcon = computed(() =>
  destination.value === 'library' ? 'file' : destinationMeta[destination.value].icon,
)
const pageTitle = computed(() =>
  destination.value === 'library'
    ? 'When manual checks break down · Lingora'
    : `${destinationMeta[destination.value].label} · Lingora`,
)

function syncTitle() {
  document.title = pageTitle.value
}

onMounted(syncTitle)

watch(pageTitle, syncTitle)

function scrollTutorIntoView() {
  nextTick(() => {
    if (window.matchMedia('(max-width: 1199px)').matches) {
      tutorRef.value?.scrollIntoView({ block: 'nearest' })
    }
  })
}

function selectPhrase() {
  phraseSelected.value = !phraseSelected.value
  if (phraseSelected.value) {
    announce('Tutor opened for at scale.')
    scrollTutorIntoView()
  } else {
    announce('Selection cleared.')
  }
}

function openSavedPhrase() {
  phraseSelected.value = true
  announce('Tutor opened for at scale.')
  scrollTutorIntoView()
}

function savePhrase() {
  if (!phraseSelected.value || phraseSaved.value) return
  phraseSaved.value = true
  announce('Saved with the sentence. First writing review in 24 hours.')
  nextTick(() => {
    savedActionsRef.value?.querySelector<HTMLElement>('button, a')?.focus()
  })
}

function backToHome() {
  destination.value = 'home'
}

watch(destination, () => {
  nextTick(() => {
    document.querySelector<HTMLElement>('#main h1')?.focus()
  })
})
</script>

<template>
  <WorkspaceShell
    v-model:active-destination="destination"
    :context-title="contextTitle"
    :context-icon="contextIcon"
    :reader="destination === 'library'"
    @open-phrase="openSavedPhrase"
  >
    <div v-if="destination === 'library'" class="reader-layout">
      <article class="reader-article" aria-labelledby="article-title">
        <div class="reader-article__content">
          <div class="reader-article__meta">
            <UiIcon name="file" size="sm" />
            <span>Engineering notes</span>
            <span aria-hidden="true">·</span>
            <span>1 min read</span>
            <UiTag v-if="phraseSaved" tone="ok" icon="bookmark-check" class="reader-article__saved">
              Phrase saved
            </UiTag>
          </div>
          <h1 id="article-title" class="reader-article__title" tabindex="-1">
            When manual checks break down
          </h1>
          <p>
            At first, we read every report by hand. With ten users, we could catch a mistake before
            anyone noticed.
          </p>
          <p>
            Manual checks worked for our prototype, but they broke down
            <UiPhrase :pressed="phraseSelected" @click="selectPhrase">at scale</UiPhrase>.
          </p>
          <p>
            By the time we reached a million users, the queue grew faster than we could clear it. We
            taught a script to flag unusual reports and left the hard calls to people.
          </p>
          <div class="reader-article__hint">
            <UiIcon name="sparkles" size="sm" />
            <span>{{
              phraseSelected
                ? 'Selected “at scale.” Tutor is keeping the phrase in view.'
                : 'Tap the highlighted phrase to discuss it with Tutor.'
            }}</span>
          </div>
        </div>
      </article>

      <aside id="tutor" ref="tutorRef" class="tutor-panel" aria-label="Tutor">
        <div class="tutor-panel__head">
          <UiIcon name="sparkles" />
          <span class="tutor-panel__title">Tutor</span>
          <span v-if="phraseSelected" class="tutor-panel__tag">Selection</span>
        </div>

        <div class="tutor-panel__body">
          <div v-if="!phraseSelected" class="tutor-empty">
            <UiIconTile icon="sparkles" />
            <h2 class="tutor-empty__title">Select a phrase to begin</h2>
            <p>
              Tap the highlighted phrase “at scale” in the article. Tutor keeps the selection
              visible while you read and asks what you notice.
            </p>
            <div class="tutor-empty__note">
              <UiIcon name="bookmark" />
              <span>
                When you save, the sentence, source, and plain-English meaning stay together.
              </span>
            </div>
          </div>

          <template v-else>
            <UiCard variant="quote" class="tutor-panel__quote">
              <div class="quote-source">
                <UiIcon name="file" size="xs" />
                <span>Selected passage · Engineering notes</span>
              </div>
              <p class="quote-term">at scale</p>
              <p class="quote-sentence">
                Manual checks worked for our prototype, but they broke down <mark>at scale</mark>.
              </p>
            </UiCard>

            <p class="tutor-label">In plain English</p>
            <p class="tutor-meaning">
              When something happens in large numbers. A method that works for ten people might fail
              for a million.
            </p>

            <div class="tutor-disclosures">
              <UiDisclosure summary="Simpler example">
                <p>
                  One cook can make ten meals. Feeding a whole city takes a kitchen that works at
                  scale.
                </p>
              </UiDisclosure>
              <UiDisclosure summary="中文解释" lang="zh-CN">
                <p>大规模地。这里指用户数量变多后，人工检查就应付不过来了。</p>
              </UiDisclosure>
            </div>

            <div v-if="!phraseSaved" class="tutor-save">
              <UiButton variant="primary" size="lg" block @click="savePhrase">
                <template #icon><UiIcon name="bookmark" /></template>
                Save phrase for review
              </UiButton>
              <p class="tutor-save__hint">
                Saves “at scale,” its sentence, source, and meaning to tomorrow’s review.
              </p>
            </div>

            <div v-else ref="savedActionsRef" class="tutor-saved">
              <div class="tutor-saved__strip">
                <UiIcon name="bookmark-check" />
                <div>
                  <b>Saved with the sentence</b><br />
                  First writing review in 24 hours. Tutor conversation kept too.
                </div>
              </div>
              <div class="tutor-saved__actions">
                <UiButton variant="outline" @click="backToHome">Back to Home</UiButton>
                <UiButton variant="ghost" @click="destination = 'library'"
                  >View in Library</UiButton
                >
              </div>
            </div>
          </template>
        </div>
      </aside>
    </div>

    <section v-else class="workspace-placeholder">
      <p class="workspace-placeholder__eyebrow">
        <UiIcon :name="destinationMeta[destination].icon" size="sm" />
        {{ destinationMeta[destination].label }}
      </p>
      <h1 tabindex="-1">{{ destinationMeta[destination].label }}</h1>
      <UiEmptyState
        :icon="destinationMeta[destination].icon"
        :title="`${destinationMeta[destination].label} screen`"
        :body="destinationMeta[destination].body"
      />
    </section>
  </WorkspaceShell>
</template>

<style scoped>
.reader-layout {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.reader-article {
  min-width: 0;
  padding: 24px clamp(16px, 4vw, 52px) 32px;
}

.reader-article__content {
  width: 100%;
  max-width: var(--read-max);
  margin-inline: auto;
}

.reader-article__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 14px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.reader-article__meta :deep(.ui-icon) {
  width: 14px;
  height: 14px;
}

.reader-article__saved {
  margin-left: 2px;
}

.reader-article__title {
  margin: 0 0 20px;
  font-size: var(--text-display);
  font-weight: var(--fw-display);
  line-height: 1.16;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.reader-article p {
  max-width: var(--read-max);
  margin: 0 0 18px;
  color: var(--text-soft);
  font-size: var(--text-reading);
  line-height: 1.68;
  text-wrap: pretty;
}

.reader-article__hint {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
}

.reader-article__hint :deep(.ui-icon) {
  width: 14px;
  height: 14px;
  color: var(--link);
}

.tutor-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.tutor-panel__head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: none;
  min-height: 44px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.tutor-panel__head :deep(.ui-icon) {
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.tutor-panel__title {
  font-size: 12.5px;
  font-weight: 600;
}

.tutor-panel__tag {
  margin-left: auto;
  padding: 2px 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.3;
}

.tutor-panel__body {
  min-height: 0;
  padding: 14px 16px 18px;
}

.tutor-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28px 20px 26px;
  text-align: center;
}

.tutor-empty :deep(.ui-icon-tile) {
  margin-bottom: 12px;
}

.tutor-empty__title {
  margin: 0 0 6px;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.tutor-empty p {
  max-width: 19rem;
  margin: 0 0 14px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.55;
}

.tutor-empty__note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  max-width: 20rem;
  padding: 10px 11px;
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-lg);
  background: var(--card);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
  text-align: left;
}

.tutor-empty__note :deep(.ui-icon) {
  width: 14px;
  height: 14px;
  flex: none;
  margin-top: 1px;
}

.tutor-panel__quote {
  margin-bottom: 14px;
}

.quote-source {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 7px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.quote-source :deep(.ui-icon) {
  width: 13px;
  height: 13px;
}

.quote-term {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.012em;
}

.quote-sentence {
  margin: 0;
  color: var(--text-soft);
  font-size: 13.5px;
  line-height: 1.56;
}

.tutor-label {
  margin: 0 0 5px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
}

.tutor-meaning {
  margin: 0 0 10px;
  color: var(--text-soft);
  font-size: 13.5px;
  line-height: 1.58;
}

.tutor-disclosures {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin: 10px 0 13px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
}

.tutor-save {
  margin-top: 3px;
}

.tutor-save__hint {
  margin: 7px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
  text-align: center;
}

.tutor-saved__strip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 11px;
  border: 1px solid var(--success-border);
  border-radius: var(--radius-lg);
  background: var(--success-bg);
  font-size: 12.5px;
  line-height: 1.45;
}

.tutor-saved__strip :deep(.ui-icon) {
  width: 15px;
  height: 15px;
  flex: none;
  margin-top: 1px;
  color: var(--success);
}

.tutor-saved__strip b {
  font-weight: 600;
}

.tutor-saved__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}

.tutor-saved__actions > * {
  flex: 1 1 auto;
}

.workspace-placeholder {
  width: 100%;
  max-width: var(--home-w);
  margin-inline: auto;
  padding: 34px clamp(16px, 4vw, 52px) 48px;
}

.workspace-placeholder__eyebrow {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}

.workspace-placeholder__eyebrow :deep(.ui-icon) {
  width: 14px;
  height: 14px;
}

.workspace-placeholder h1 {
  margin: 0 0 16px;
  font-size: var(--text-title-lg);
  font-weight: var(--fw-display);
  line-height: 1.16;
  letter-spacing: -0.03em;
}

@media (max-width: 759px) {
  .reader-article {
    padding: 24px 16px 28px;
  }

  .reader-article p {
    font-size: 17px;
    line-height: 1.62;
  }
}

@media (min-width: 1200px) {
  .reader-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--tutor-w);
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .reader-article {
    min-height: 0;
    padding-top: 34px;
    overflow-y: auto;
  }

  .tutor-panel {
    min-height: 0;
    border-top: 0;
    border-left: 1px solid var(--border);
    overflow-y: auto;
  }

  .tutor-panel__head {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
  }
}
</style>
