<script setup lang="ts">
import { nextTick } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    dialog?: boolean
    closeLabel?: string
    initialFocus?: string
  }>(),
  {
    dialog: false,
    closeLabel: 'Close',
  },
)

const open = defineModel<boolean>('open', { default: false })

function onOpenAutoFocus(event: Event) {
  if (!props.initialFocus) return
  event.preventDefault()
  const container = event.target as HTMLElement | null
  nextTick(() => {
    container?.querySelector<HTMLElement>(props.initialFocus ?? '')?.focus()
  })
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="ui-sheet__backdrop" />
      <DialogContent
        class="ui-sheet"
        :class="{ 'ui-sheet--dialog': dialog }"
        aria-modal="true"
        @open-auto-focus="onOpenAutoFocus"
      >
        <div class="ui-sheet__handle" aria-hidden="true" />
        <div class="ui-sheet__head">
          <DialogTitle class="ui-sheet__title">{{ title }}</DialogTitle>
          <DialogClose class="ui-sheet__close" :aria-label="closeLabel">
            <UiIcon name="x" />
          </DialogClose>
        </div>
        <DialogDescription v-if="description" class="ui-sheet__description">
          {{ description }}
        </DialogDescription>
        <DialogDescription v-else class="sr-only">
          Press Escape to close this dialog.
        </DialogDescription>
        <div class="ui-sheet__body">
          <slot />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.ui-sheet__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-backdrop);
  background: var(--scrim);
}

.ui-sheet {
  position: fixed;
  left: 50%;
  bottom: 0;
  z-index: var(--z-sheet);
  display: flex;
  flex-direction: column;
  width: min(100%, var(--sheet-w));
  max-height: 84dvh;
  padding: 8px 16px calc(18px + env(safe-area-inset-bottom, 0px));
  border: 1px solid var(--border-strong);
  border-bottom: 0;
  border-radius: var(--radius-3xl) var(--radius-3xl) 0 0;
  background: var(--surface);
  box-shadow: var(--shadow-pop);
  color: var(--text);
  overflow-y: auto;
  transform: translateX(-50%);
}

.ui-sheet--dialog {
  bottom: auto;
  top: 50%;
  width: min(calc(100% - 32px), 540px);
  max-height: 80dvh;
  border-bottom: 1px solid var(--border-strong);
  border-radius: var(--radius-3xl);
  transform: translate(-50%, -50%);
}

.ui-sheet__handle {
  width: 36px;
  height: 4px;
  flex: none;
  margin: 2px auto 8px;
  border-radius: var(--radius-full);
  background: var(--border-strong);
}

.ui-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex: none;
  padding: 2px 0 10px;
  border-bottom: 1px solid var(--border);
}

.ui-sheet__title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.ui-sheet__close {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--icon-btn);
  height: var(--icon-btn);
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.ui-sheet__close :deep(.ui-icon) {
  width: 18px;
  height: 18px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-sheet__close:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.ui-sheet__description {
  margin: 0;
  padding: 10px 0 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.ui-sheet__body {
  min-height: 0;
  padding-top: 2px;
}

@media (min-width: 760px) {
  .ui-sheet--dialog {
    width: min(calc(100% - 48px), 540px);
  }
}

@media (max-width: 759px) {
  .ui-sheet--dialog {
    top: auto;
    bottom: 0;
    width: 100%;
    max-width: 100%;
    border-bottom: 0;
    border-radius: var(--radius-3xl) var(--radius-3xl) 0 0;
    transform: translateX(-50%);
  }
}

@media (pointer: coarse) {
  .ui-sheet__close {
    width: var(--icon-btn-touch);
    height: var(--icon-btn-touch);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .ui-sheet__backdrop[data-state='open'] {
    animation: ui-sheet-fade var(--dur-base) ease;
  }

  .ui-sheet[data-state='open'] {
    animation: ui-sheet-in var(--dur-base) var(--ease-standard);
  }
}

@keyframes ui-sheet-fade {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes ui-sheet-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@media (min-width: 760px) and (prefers-reduced-motion: no-preference) {
  .ui-sheet--dialog[data-state='open'] {
    animation-name: ui-sheet-dialog-in;
  }
}

@keyframes ui-sheet-dialog-in {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
</style>
