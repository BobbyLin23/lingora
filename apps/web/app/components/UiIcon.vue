<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'brand'
  }>(),
  { size: 'md' },
)
</script>

<template>
  <svg class="ui-icon" :class="`ui-icon--${size}`" aria-hidden="true" focusable="false">
    <use :href="`#i-${name}`" />
  </svg>
</template>
