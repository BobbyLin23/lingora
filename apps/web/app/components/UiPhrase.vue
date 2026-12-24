<script setup lang="ts">
withDefaults(
  defineProps<{
    pressed?: boolean
    wrap?: boolean
  }>(),
  { pressed: false, wrap: false },
)
</script>

<template>
  <button
    type="button"
    class="ui-phrase"
    :class="{ 'ui-phrase--wrap': wrap }"
    :aria-pressed="pressed ? 'true' : 'false'"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-phrase {
  display: inline;
  margin: 0 -3px;
  padding: 1px 3px;
  border: 0;
  border-bottom: 1.5px solid var(--selection-line);
  border-radius: var(--radius-xs);
  background: var(--selection);
  color: var(--text);
  font: inherit;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    box-shadow var(--dur-fast) ease;
}

.ui-phrase--wrap {
  white-space: normal;
}

@media (hover: hover) and (pointer: fine) {
  .ui-phrase:hover {
    box-shadow: 0 0 0 2px var(--selection);
  }
}

.ui-phrase[aria-pressed='true'] {
  box-shadow: 0 0 0 2px var(--selection);
}

@media (pointer: coarse) {
  .ui-phrase {
    position: relative;
  }

  .ui-phrase::after {
    content: '';
    position: absolute;
    inset: -10px -6px;
    min-height: 44px;
  }
}
</style>
