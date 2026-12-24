<script setup lang="ts">
defineProps<{
  summary: string
  lang?: string
}>()
</script>

<template>
  <details class="ui-details">
    <summary>
      <UiIcon name="chevron-right" class="ui-details__chevron" />
      <span>{{ summary }}</span>
    </summary>
    <div class="ui-details__body" :lang="lang">
      <slot />
    </div>
  </details>
</template>

<style scoped>
.ui-details {
  margin-top: 6px;
}

.ui-details > summary {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  padding: 3px 0;
  border-radius: 4px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  list-style: none;
  cursor: pointer;
}

.ui-details > summary::-webkit-details-marker {
  display: none;
}

.ui-details__chevron {
  width: 13px;
  height: 13px;
  transition: transform var(--dur-fast) ease;
}

.ui-details[open] > summary .ui-details__chevron {
  transform: rotate(90deg);
}

@media (hover: hover) and (pointer: fine) {
  .ui-details > summary:hover {
    color: var(--text);
  }
}

.ui-details__body {
  margin-top: 5px;
  padding-left: 10px;
  border-left: 2px solid var(--border);
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.55;
}

.ui-details__body :deep(p) {
  margin: 0 0 8px;
}

.ui-details__body :deep(p:last-child) {
  margin-bottom: 0;
}

@media (pointer: coarse) {
  .ui-details > summary {
    min-height: var(--control-h-touch);
    padding: 8px 0;
  }
}
</style>
