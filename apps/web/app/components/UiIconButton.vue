<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    icon: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' },
)
</script>

<template>
  <button
    type="button"
    class="ui-icon-btn"
    :class="{ 'ui-icon-btn--sm': size === 'sm' }"
    :aria-label="label"
  >
    <UiIcon :name="icon" />
  </button>
</template>

<style scoped>
.ui-icon-btn {
  width: var(--icon-btn);
  height: var(--icon-btn);
  flex: none;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.ui-icon-btn :deep(.ui-icon) {
  width: 18px;
  height: 18px;
}

.ui-icon-btn--sm :deep(.ui-icon) {
  width: 16px;
  height: 16px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-icon-btn:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.ui-icon-btn[aria-expanded='true'] {
  background: var(--active);
  color: var(--text);
}

@media (pointer: coarse) {
  .ui-icon-btn {
    width: var(--icon-btn-touch);
    height: var(--icon-btn-touch);
  }
}
</style>
