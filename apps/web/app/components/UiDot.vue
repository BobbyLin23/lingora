<script setup lang="ts">
withDefaults(
  defineProps<{
    status?: 'idle' | 'due' | 'done' | 'wait' | 'read' | 'saved'
  }>(),
  { status: 'idle' },
)
</script>

<template>
  <span class="ui-dot" :class="`ui-dot--${status}`" aria-hidden="true" />
</template>

<style scoped>
.ui-dot {
  display: inline-block;
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-full);
  background: var(--faint);
}

.ui-dot--due,
.ui-dot--saved {
  background: var(--link);
}

.ui-dot--done {
  background: var(--success);
}

.ui-dot--wait {
  background: var(--warning);
}

.ui-dot--read {
  background: var(--text-soft);
}

.ui-dot--idle {
  background: var(--faint);
}
</style>
