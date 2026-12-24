<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
  }>(),
  { label: 'Loading…' },
)
</script>

<template>
  <div class="ui-skeleton" aria-busy="true">
    <span class="sr-only">{{ label }}</span>
    <div class="ui-skeleton__content" aria-hidden="true">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.ui-skeleton {
  min-width: 0;
}

.ui-skeleton__content {
  display: contents;
}
</style>
