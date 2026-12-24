<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    body?: string
    icon?: string
  }>(),
  { icon: 'bookmark' },
)
</script>

<template>
  <div class="ui-empty">
    <UiIconTile :icon="icon" size="lg" />
    <h3 class="ui-empty__title">{{ title }}</h3>
    <p v-if="body" class="ui-empty__body">{{ body }}</p>
    <div v-if="$slots.default" class="ui-empty__actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ui-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 26rem;
  margin-inline: auto;
  padding: 20px 16px;
  text-align: center;
}

.ui-empty :deep(.ui-icon-tile) {
  margin-bottom: 12px;
}

.ui-empty__title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.ui-empty__body {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.55;
  text-wrap: pretty;
}

.ui-empty__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}
</style>
