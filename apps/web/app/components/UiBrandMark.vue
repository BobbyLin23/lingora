<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
  }>(),
  { size: 24 },
)
</script>

<template>
  <svg
    class="brand-logo"
    viewBox="0 0 28 28"
    :width="size"
    :height="size"
    aria-hidden="true"
    focusable="false"
  >
    <path
      class="book"
      d="M14 5.2C11.7 3.8 8.6 3.4 5.5 4.1v16.1c3.1-.7 6.2-.3 8.5 1.1 2.3-1.4 5.4-1.8 8.5-1.1V4.1c-3.1-.7-6.2-.3-8.5 1.1Z"
    />
    <path
      class="book"
      d="M14 5.2v16.1M7.2 9.2c1.4-.2 2.7 0 3.9.6M7.2 13c1.4-.2 2.7 0 3.9.6M16.9 9.8c1.2-.6 2.5-.8 3.9-.6M16.9 13.6c1.2-.6 2.5-.8 3.9-.6"
    />
    <circle class="spark" cx="21" cy="7" r="2.1" />
  </svg>
</template>

<style scoped>
.brand-logo .book {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.brand-logo .spark {
  fill: var(--link);
}
</style>
