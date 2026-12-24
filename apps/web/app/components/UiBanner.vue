<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    tone?: 'danger' | 'info' | 'success' | 'warning' | 'neutral'
    icon?: string
    role?: 'alert' | 'status'
  }>(),
  { tone: 'neutral' },
)

const defaultIcons: Record<string, string> = {
  danger: 'alert',
  info: 'info',
  success: 'check',
  warning: 'lightbulb',
  neutral: 'info',
}

const resolvedIcon = computed(() => props.icon ?? defaultIcons[props.tone] ?? 'info')
</script>

<template>
  <div class="ui-banner" :class="`ui-banner--${tone}`" :role="role">
    <UiIcon :name="resolvedIcon" />
    <div class="ui-banner__body">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ui-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--card);
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.ui-banner > :deep(.ui-icon) {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  color: var(--muted);
}

.ui-banner__body {
  min-width: 0;
  flex: 1;
}

.ui-banner :deep(b) {
  font-weight: 600;
}

.ui-banner--danger {
  background: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--text);
}

.ui-banner--danger > :deep(.ui-icon) {
  color: var(--danger);
}

.ui-banner--info {
  background: var(--info-bg);
  border-color: var(--info-border);
  color: var(--text-soft);
}

.ui-banner--info > :deep(.ui-icon) {
  color: var(--info);
}

.ui-banner--success {
  background: var(--success-bg);
  border-color: var(--success-border);
  color: var(--text);
}

.ui-banner--success > :deep(.ui-icon) {
  color: var(--success);
}

.ui-banner--warning {
  background: var(--warning-bg);
  border-color: var(--warning-border);
  color: var(--text);
}

.ui-banner--warning > :deep(.ui-icon) {
  color: var(--warning);
}
</style>
