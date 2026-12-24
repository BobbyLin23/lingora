<script setup lang="ts">
import { computed } from 'vue'
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'

interface SegmentedOption {
  value: string
  label: string
  icon?: string
}

const props = defineProps<{
  modelValue: string
  label: string
  options: SegmentedOption[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const columnClass = computed(() => {
  if (props.options.length === 4) return 'ui-segmented--four'
  if (props.options.length === 3) return 'ui-segmented--three'
  if (props.options.length === 1) return 'ui-segmented--one'
  return 'ui-segmented--two'
})

function handleUpdate(value: unknown) {
  const list = Array.isArray(value) ? value : [value]
  const next = [...list].reverse().find((item): item is string => typeof item === 'string')
  if (next && next !== props.modelValue) emit('update:modelValue', next)
}
</script>

<template>
  <ToggleGroupRoot
    class="ui-segmented"
    :class="columnClass"
    type="multiple"
    :roving-focus="false"
    :model-value="[modelValue]"
    role="group"
    :aria-label="label"
    @update:model-value="handleUpdate"
  >
    <ToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      class="ui-segmented__btn"
    >
      <UiIcon v-if="option.icon" :name="option.icon" />
      <span>{{ option.label }}</span>
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>

<style scoped>
.ui-segmented {
  display: inline-grid;
  grid-template-columns: repeat(var(--ui-segmented-cols, 2), minmax(0, 1fr));
  gap: 5px;
  max-width: 100%;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--card);
}

.ui-segmented--one {
  --ui-segmented-cols: 1;
}

.ui-segmented--two {
  --ui-segmented-cols: 2;
}

.ui-segmented--three {
  --ui-segmented-cols: 3;
}

.ui-segmented--four {
  --ui-segmented-cols: 4;
}

.ui-segmented__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--control-h-md);
  padding: 0 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.ui-segmented__btn :deep(.ui-icon) {
  width: 15px;
  height: 15px;
}

@media (hover: hover) and (pointer: fine) {
  .ui-segmented__btn:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.ui-segmented__btn[aria-pressed='true'] {
  background: var(--surface-2);
  color: var(--text);
  box-shadow: var(--shadow-card);
}

@media (max-width: 759px) {
  .ui-segmented {
    width: 100%;
  }

  .ui-segmented--four {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ui-segmented__btn {
    padding: 0 6px;
    font-size: 12px;
  }
}

@media (pointer: coarse) {
  .ui-segmented__btn {
    min-height: var(--control-h-touch);
  }
}
</style>
