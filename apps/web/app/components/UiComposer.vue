<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    id?: string
    label?: string
    labelledby?: string
    placeholder?: string
    busy?: boolean
    error?: string | null
    hintUsed?: boolean
    showHint?: boolean
    sendLabel?: string
    sendDisabled?: boolean
    skipLabel?: string
    draftStatus?: string
    hintStatus?: string
    hintNote?: string
    shortcutHint?: string
  }>(),
  {
    label: 'Your reply',
    placeholder: 'Write a sentence in English…',
    busy: false,
    error: null,
    hintUsed: false,
    showHint: true,
    sendLabel: 'Send reply',
    sendDisabled: false,
    draftStatus: 'Draft saved',
    hintStatus: 'Hint recorded · Assisted attempt',
    hintNote: 'Using Hint records an assisted attempt.',
    shortcutHint: 'Enter to submit · Shift+Enter for a new line',
  },
)

const emit = defineEmits<{
  submit: []
  hint: []
  skip: []
}>()

const model = defineModel<string>({ required: true })
const generatedId = useId()
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const draftStatusId = computed(() => `${generatedId}-draft-status`)
const hintStatusId = computed(() => `${generatedId}-hint-status`)
const hintNoteId = computed(() => `${generatedId}-hint-note`)
const shortcutId = computed(() => `${generatedId}-shortcut`)
const errorId = computed(() => `${generatedId}-error`)

const hasDraft = computed(() => model.value.trim().length > 0)
const canSend = computed(() => hasDraft.value && !props.busy && !props.sendDisabled)
const effectiveSendLabel = computed(() => (props.error ? 'Retry' : props.sendLabel))

const describedBy = computed(() => {
  const ids = [draftStatusId.value, hintStatusId.value, hintNoteId.value]
  if (props.shortcutHint) ids.push(shortcutId.value)
  if (props.error) ids.push(errorId.value)
  return ids.join(' ')
})

function resize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  const next = Math.min(Math.max(el.scrollHeight, 48), 180)
  el.style.height = `${next}px`
  el.style.overflowY = el.scrollHeight > 180 ? 'auto' : 'hidden'
}

function onInput(event: Event) {
  model.value = (event.target as HTMLTextAreaElement).value
  resize()
}

function trySubmit() {
  if (!canSend.value) return
  emit('submit')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter') return
  if (event.isComposing || event.keyCode === 229) return
  if (event.metaKey || event.ctrlKey) {
    event.preventDefault()
    trySubmit()
    return
  }
  if (!event.shiftKey) {
    event.preventDefault()
    trySubmit()
  }
}

onMounted(() => {
  nextTick(resize)
})

watch(model, () => {
  nextTick(resize)
})
</script>

<template>
  <div class="ui-composer-wrap">
    <slot name="above" />
    <UiBanner v-if="error" :id="errorId" tone="danger" role="alert" class="ui-composer__error">
      {{ error }}
    </UiBanner>
    <form
      class="ui-composer"
      novalidate
      :aria-busy="busy ? 'true' : undefined"
      @submit.prevent="trySubmit"
    >
      <textarea
        :id="id"
        ref="textareaRef"
        class="ui-composer__input"
        rows="1"
        :value="model"
        :placeholder="placeholder"
        :aria-label="labelledby ? undefined : label"
        :aria-labelledby="labelledby"
        :aria-describedby="describedBy"
        enterkeyhint="send"
        @input="onInput"
        @keydown="onKeydown"
      />
      <div class="ui-composer__foot">
        <div class="ui-composer__left">
          <UiChipButton
            v-if="showHint && !hintUsed"
            icon="lightbulb"
            :pressed="false"
            :aria-describedby="hintNoteId"
            title="Hint"
            @click="emit('hint')"
          >
            Hint
          </UiChipButton>
          <span v-else-if="hintUsed" class="ui-composer__hint-used">
            <UiIcon name="lightbulb" />
            Hint used
          </span>
          <span class="ui-composer__statuses">
            <span :id="draftStatusId" class="ui-composer__status">
              {{ hasDraft ? draftStatus : '' }}
            </span>
            <span :id="hintStatusId" class="ui-composer__status">
              {{ hintUsed ? hintStatus : '' }}
            </span>
          </span>
        </div>
        <div class="ui-composer__right">
          <UiSendButton :label="effectiveSendLabel" :disabled="!canSend" :busy="busy" />
        </div>
      </div>
    </form>
    <div v-if="skipLabel || shortcutHint" class="ui-composer__footnote">
      <button v-if="skipLabel" type="button" class="ui-composer__skip" @click="emit('skip')">
        {{ skipLabel }}
      </button>
      <span v-else />
      <span v-if="shortcutHint" :id="shortcutId" class="ui-composer__shortcut">
        {{ shortcutHint }}
      </span>
    </div>
    <p :id="hintNoteId" class="sr-only">{{ hintNote }}</p>
  </div>
</template>

<style scoped>
.ui-composer-wrap {
  width: 100%;
  max-width: var(--thread-w);
  margin-inline: auto;
}

.ui-composer__error {
  margin-bottom: 8px;
}

.ui-composer {
  display: flex;
  flex-direction: column;
  margin: 0;
  border: 1px solid var(--composer-border);
  border-radius: var(--radius-2xl);
  background: var(--composer-bg);
  box-shadow: var(--composer-shadow);
  transition:
    border-color var(--dur-fast) ease,
    box-shadow var(--dur-fast) ease;
}

.ui-composer:focus-within {
  border-color: var(--composer-focus);
  box-shadow: var(--composer-focus-shadow);
}

.ui-composer__input {
  display: block;
  width: 100%;
  min-height: var(--composer-min);
  max-height: var(--composer-max);
  padding: 14px 16px 4px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font: 15px/1.55 var(--font-sans);
  resize: none;
  overflow-y: auto;
}

.ui-composer__input::placeholder {
  color: var(--muted);
}

.ui-composer__input:focus-visible {
  outline: none;
}

.ui-composer__foot {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 6px 10px 10px;
}

.ui-composer__left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}

.ui-composer__right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  margin-left: auto;
}

.ui-composer__hint-used {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  color: var(--warning);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.ui-composer__hint-used :deep(.ui-icon) {
  width: 15px;
  height: 15px;
}

.ui-composer__statuses {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.ui-composer__status {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}

.ui-composer__status:not(:empty) + .ui-composer__status:not(:empty)::before {
  content: '·';
  margin-right: 5px;
  color: var(--faint);
}

.ui-composer__footnote {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
}

.ui-composer__skip {
  padding: 2px 5px;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-composer__skip:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.ui-composer__shortcut {
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}

@media (max-width: 759px) {
  .ui-composer__input {
    font-size: 16px;
  }

  .ui-composer__shortcut {
    display: none;
  }
}

@media (pointer: coarse) {
  .ui-composer__skip {
    min-height: var(--control-h-touch);
    padding: 4px 8px;
  }

  .ui-composer__hint-used {
    height: var(--control-h-touch);
    padding: 0 10px;
  }
}
</style>
