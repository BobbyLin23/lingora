<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
  }>(),
  { icon: 'check' },
)
</script>

<template>
  <span class="ui-xp-pill">
    <UiIcon :name="icon" />
    <slot />
  </span>
</template>

<style scoped>
.ui-xp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  min-height: 26px;
  padding: 4px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--card);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.ui-xp-pill :deep(.ui-icon) {
  width: 14px;
  height: 14px;
  color: var(--success);
}
</style>
