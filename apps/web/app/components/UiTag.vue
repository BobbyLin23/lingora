<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'default' | 'warn' | 'ok' | 'info'
    icon?: string
  }>(),
  { tone: 'default' },
)
</script>

<template>
  <span class="ui-tag" :class="`ui-tag--${tone}`">
    <UiIcon v-if="icon" :name="icon" />
    <slot />
  </span>
</template>

<style scoped>
.ui-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 20px;
  padding: 1px 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}

.ui-tag :deep(.ui-icon) {
  width: 12px;
  height: 12px;
}

.ui-tag--warn {
  color: var(--warning);
  border-color: var(--warning-border);
  background: var(--warning-bg);
}

.ui-tag--ok {
  color: var(--success);
  border-color: var(--success-border);
  background: var(--success-bg);
}

.ui-tag--info {
  color: var(--info);
  border-color: var(--info-border);
  background: var(--info-bg);
}
</style>
