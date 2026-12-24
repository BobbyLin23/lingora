<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
    used?: boolean
    pressed?: boolean
  }>(),
  { used: false },
)
</script>

<template>
  <button
    type="button"
    class="ui-chip-btn"
    :class="{ 'ui-chip-btn--used': used }"
    :aria-pressed="pressed"
  >
    <UiIcon v-if="icon" :name="icon" />
    <slot />
  </button>
</template>

<style scoped>
.ui-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.ui-chip-btn :deep(.ui-icon) {
  width: 15px;
  height: 15px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-chip-btn:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.ui-chip-btn--used {
  color: var(--warning);
}

@media (pointer: coarse) {
  .ui-chip-btn {
    height: var(--control-h-touch);
    padding: 0 10px;
  }
}
</style>
