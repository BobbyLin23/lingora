<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?:
      | 'default'
      | 'task'
      | 'source'
      | 'saved'
      | 'quote'
      | 'locked'
      | 'metric'
      | 'next-review'
      | 'compare'
    due?: boolean
  }>(),
  { variant: 'default', due: false },
)
</script>

<template>
  <div class="ui-card" :class="[`ui-card--${variant}`, { 'is-due': due }]">
    <slot />
  </div>
</template>

<style scoped>
.ui-card {
  min-width: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-2xl);
}

.ui-card--default {
  padding: 16px;
}

.ui-card--task {
  padding: 18px;
  box-shadow: var(--shadow-card);
}

.ui-card--task.is-due {
  border-color: var(--border-strong);
}

.ui-card--task :deep(h2),
.ui-card--task :deep(h3) {
  margin: 0 0 7px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.018em;
  text-wrap: balance;
}

.ui-card--task :deep(h4) {
  margin: 0 0 7px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.015em;
}

.ui-card--task :deep(p) {
  max-width: 37rem;
  margin: 0 0 16px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.6;
  text-wrap: pretty;
}

.ui-card--source {
  padding: 17px 18px;
  box-shadow: var(--shadow-card);
}

.ui-card--source :deep(h3) {
  margin: 0 0 3px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.012em;
}

.ui-card--source :deep(p) {
  max-width: 35rem;
  margin: 0 0 14px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.55;
}

.ui-card--saved {
  padding: 16px 18px;
}

.ui-card--saved :deep(h3) {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.015em;
}

.ui-card--quote {
  padding: 12px 13px;
  background: var(--card);
  border-radius: var(--radius-xl);
}

.ui-card--locked {
  max-width: 32rem;
  padding: 26px 24px;
  text-align: center;
}

.ui-card--locked :deep(h3) {
  margin: 0 0 7px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.ui-card--locked :deep(p) {
  max-width: 25rem;
  margin: 0 auto 16px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.55;
}

.ui-card--metric {
  padding: 16px;
}

.ui-card--next-review {
  padding: 15px 16px;
  border-radius: var(--radius-xl);
}

.ui-card--next-review :deep(h4) {
  margin: 0 0 4px;
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.ui-card--next-review :deep(p) {
  margin: 0;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.ui-card--compare {
  padding: 0;
  border-radius: var(--radius-xl);
  overflow: hidden;
}

.ui-card--compare :deep(.ui-card__row) {
  padding: 14px 16px;
}

.ui-card--compare :deep(.ui-card__row + .ui-card__row) {
  border-top: 1px solid var(--border);
}

.ui-card--compare :deep(.ui-card__label) {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.ui-card--compare :deep(.ui-card__text) {
  margin: 0;
  color: var(--text-soft);
  font-size: 14px;
  line-height: 1.62;
}
</style>
