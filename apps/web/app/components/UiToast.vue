<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    message: string
    tone?: 'info' | 'error'
    duration?: number
    actionLabel?: string
  }>(),
  {
    tone: 'info',
    duration: 4000,
  },
)

const emit = defineEmits<{
  action: []
}>()

const open = defineModel<boolean>('open', { default: false })
let timer: ReturnType<typeof setTimeout> | undefined

function clearTimer() {
  if (timer) {
    clearTimeout(timer)
    timer = undefined
  }
}

function close() {
  clearTimer()
  open.value = false
}

function onAction() {
  emit('action')
}

watch(
  open,
  (isOpen) => {
    clearTimer()
    if (!isOpen || props.tone === 'error' || props.duration <= 0) return
    timer = setTimeout(() => {
      open.value = false
    }, props.duration)
  },
  { immediate: true },
)

onBeforeUnmount(clearTimer)
</script>

<template>
  <Transition name="ui-toast">
    <div v-if="open" class="ui-toast" :class="`ui-toast--${tone}`">
      <span class="ui-toast__message">{{ message }}</span>
      <button v-if="actionLabel" type="button" class="ui-toast__action" @click="onAction">
        {{ actionLabel }}
      </button>
      <button
        v-if="tone === 'error'"
        type="button"
        class="ui-toast__close"
        aria-label="Dismiss notification"
        @click="close"
      >
        <UiIcon name="x" />
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.ui-toast {
  position: fixed;
  left: 50%;
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  z-index: var(--z-toast);
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(92vw, 420px);
  padding: 10px 14px;
  border: 1px solid var(--toast-border);
  border-radius: var(--radius-lg);
  background: var(--toast-bg);
  color: var(--toast-fg);
  box-shadow: var(--shadow-pop);
  font-size: 12.5px;
  line-height: 1.45;
  transform: translateX(-50%);
}

.ui-toast__message {
  min-width: 0;
}

.ui-toast__action {
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--toast-fg);
  font-size: 12.5px;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.ui-toast__close {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--toast-fg);
}

.ui-toast__close :deep(.ui-icon) {
  width: 14px;
  height: 14px;
}

.ui-toast-enter-active,
.ui-toast-leave-active {
  transition:
    opacity var(--dur-base) ease,
    transform var(--dur-base) var(--ease-standard);
}

.ui-toast-enter-from,
.ui-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}

@media (max-width: 759px) {
  .ui-toast {
    bottom: calc(16px + env(safe-area-inset-bottom, 0px) + var(--bottom-nav-h));
  }
}

@media (pointer: coarse) {
  .ui-toast__close {
    width: 44px;
    height: 44px;
  }
}
</style>
