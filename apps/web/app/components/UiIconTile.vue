<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    icon?: string
    size?: 'sm' | 'md' | 'lg'
    tone?: 'default' | 'success' | 'warning' | 'info' | 'danger'
  }>(),
  {
    size: 'md',
    tone: 'default',
  },
)

const iconSize = computed(
  () => ({ sm: 'md', md: 'lg', lg: 'xl' })[props.size] as 'md' | 'lg' | 'xl',
)
</script>

<template>
  <span class="ui-icon-tile" :class="[`ui-icon-tile--${size}`, `ui-icon-tile--${tone}`]">
    <slot>
      <UiIcon v-if="icon" :name="icon" :size="iconSize" />
    </slot>
  </span>
</template>

<style scoped>
.ui-icon-tile {
  display: grid;
  place-items: center;
  flex: none;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text-soft);
}

.ui-icon-tile--sm {
  width: 32px;
  height: 32px;
  border-radius: 9px;
}

.ui-icon-tile--md {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-lg);
}

.ui-icon-tile--lg {
  width: 42px;
  height: 42px;
  border-radius: var(--radius-xl);
}

.ui-icon-tile--success {
  border-color: var(--success-border);
  background: var(--success-bg);
  color: var(--success);
}

.ui-icon-tile--warning {
  border-color: var(--warning-border);
  background: var(--warning-bg);
  color: var(--warning);
}

.ui-icon-tile--info {
  border-color: var(--info-border);
  background: var(--info-bg);
  color: var(--info);
}

.ui-icon-tile--danger {
  border-color: var(--danger-border);
  background: var(--danger-bg);
  color: var(--danger);
}
</style>
