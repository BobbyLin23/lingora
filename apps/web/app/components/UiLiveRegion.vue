<template>
  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    {{ message }}
  </div>
</template>

<script setup lang="ts">
const { message } = useLiveAnnouncer()
</script>
