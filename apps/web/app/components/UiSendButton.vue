<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    disabled?: boolean
    busy?: boolean
  }>(),
  {
    label: 'Send reply',
    disabled: false,
    busy: false,
  },
)
</script>

<template>
  <button
    type="submit"
    class="ui-send-btn"
    :aria-label="label"
    :disabled="disabled || busy"
    :aria-busy="busy ? 'true' : undefined"
  >
    <span v-if="busy" class="ui-spinner" aria-hidden="true" />
    <UiIcon v-else name="arrow-up" />
  </button>
</template>

<style scoped>
.ui-send-btn {
  width: var(--send-btn);
  height: var(--send-btn);
  flex: none;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--primary-bg);
  color: var(--primary-fg);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease,
    transform var(--dur-press) ease;
}

.ui-send-btn :deep(.ui-icon) {
  width: 17px;
  height: 17px;
  stroke-width: 2;
}

.ui-send-btn :deep(.ui-spinner) {
  width: 15px;
  height: 15px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-send-btn:hover:not(:disabled) {
    background: var(--primary-hover);
  }
}

.ui-send-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.ui-send-btn:disabled {
  background: var(--disabled-bg);
  color: var(--disabled-fg);
  cursor: not-allowed;
}

@media (pointer: coarse) {
  .ui-send-btn {
    width: var(--send-btn-touch);
    height: var(--send-btn-touch);
  }
}
</style>
