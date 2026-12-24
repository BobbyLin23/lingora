<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'outline' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    loading?: boolean
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
    to?: string
    href?: string
    block?: boolean
  }>(),
  {
    variant: 'outline',
    size: 'md',
    loading: false,
    disabled: false,
    type: 'button',
    block: false,
  },
)

const isDisabled = computed(() => props.disabled || props.loading)
const classes = computed(() => [
  'ui-btn',
  `ui-btn--${props.variant}`,
  `ui-btn--${props.size}`,
  { 'ui-btn--block': props.block },
])

function blockLink(event: MouseEvent) {
  if (isDisabled.value) event.preventDefault()
}
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    :class="classes"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click="blockLink"
  >
    <span v-if="loading" class="ui-spinner" aria-hidden="true" />
    <slot v-else name="icon" />
    <slot />
  </NuxtLink>
  <a
    v-else-if="href"
    :href="isDisabled ? undefined : href"
    :class="classes"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click="blockLink"
  >
    <span v-if="loading" class="ui-spinner" aria-hidden="true" />
    <slot v-else name="icon" />
    <slot />
  </a>
  <button
    v-else
    :type="type"
    :class="classes"
    :disabled="isDisabled"
    :aria-busy="loading ? 'true' : undefined"
  >
    <span v-if="loading" class="ui-spinner" aria-hidden="true" />
    <slot v-else name="icon" />
    <slot />
  </button>
</template>

<style scoped>
.ui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--control-h-md);
  padding: 0 12px;
  border: 1px solid var(--border-control);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text);
  font-size: 12.5px;
  font-weight: var(--fw-label);
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    border-color var(--dur-fast) ease,
    color var(--dur-fast) ease,
    transform var(--dur-press) ease;
}

.ui-btn :deep(.ui-icon) {
  width: 15px;
  height: 15px;
}

.ui-btn:hover {
  text-decoration: none;
}

@media (hover: hover) and (pointer: fine) {
  .ui-btn:not(:disabled):not([aria-disabled='true']):hover {
    background: var(--hover);
    border-color: var(--border-control-hover);
  }

  .ui-btn--primary:not(:disabled):not([aria-disabled='true']):hover {
    background: var(--primary-hover);
    border-color: var(--primary-hover);
  }

  .ui-btn--ghost:not(:disabled):not([aria-disabled='true']):hover {
    color: var(--text);
    background: var(--hover);
    border-color: transparent;
  }

  .ui-btn--danger:not(:disabled):not([aria-disabled='true']):hover {
    background: var(--danger-bg);
    border-color: var(--danger);
  }
}

.ui-btn:not(:disabled):not([aria-disabled='true']):active {
  background: var(--active);
}

.ui-btn--primary:not(:disabled):not([aria-disabled='true']):active {
  background: var(--primary-active);
  border-color: var(--primary-active);
}

.ui-btn--primary {
  background: var(--primary-bg);
  color: var(--primary-fg);
  border-color: var(--primary-bg);
}

.ui-btn--outline {
  background: var(--surface);
  border-color: var(--border-control);
  color: var(--text);
}

.ui-btn--ghost {
  border-color: transparent;
  background: transparent;
  color: var(--muted);
  padding-inline: 8px;
}

.ui-btn--danger {
  color: var(--danger);
  border-color: var(--danger-border);
  background: var(--danger-bg);
}

.ui-btn--sm {
  min-height: var(--control-h-sm);
  padding-inline: 8px;
  font-size: 12px;
  border-radius: var(--radius-md);
}

.ui-btn--md {
  min-height: var(--control-h-md);
  padding-inline: 12px;
  border-radius: var(--radius-md);
}

.ui-btn--lg {
  min-height: var(--control-h-lg);
  padding-inline: 14px;
  font-size: 13px;
  border-radius: var(--radius-lg);
}

.ui-btn--sm.ui-btn--ghost,
.ui-btn--lg.ui-btn--ghost {
  padding-inline: 8px;
}

.ui-btn--block {
  width: 100%;
}

.ui-btn:disabled,
.ui-btn[aria-disabled='true'] {
  background: var(--disabled-bg);
  color: var(--disabled-fg);
  border-color: transparent;
  cursor: not-allowed;
}

.ui-btn--ghost:disabled,
.ui-btn--ghost[aria-disabled='true'] {
  background: transparent;
  color: var(--faint);
  border-color: transparent;
}

@media (pointer: coarse) {
  .ui-btn,
  .ui-btn--sm,
  .ui-btn--md,
  .ui-btn--lg {
    min-height: var(--control-h-touch);
  }
}
</style>
