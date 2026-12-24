<script setup lang="ts">
import { computed, useId } from 'vue'

interface FieldOption {
  value: string
  label: string
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    label: string
    id?: string
    type?: 'text' | 'search' | 'email' | 'url' | 'password' | 'select'
    options?: FieldOption[]
    placeholder?: string
    help?: string
    error?: string
    disabled?: boolean
    required?: boolean
    autocomplete?: string
    name?: string
  }>(),
  {
    type: 'text',
    disabled: false,
    required: false,
  },
)

const model = defineModel<string>({ required: true })
const generatedId = useId()
const fieldId = computed(() => props.id ?? `field-${generatedId}`)
const helpId = computed(() => `${fieldId.value}-help`)
const errorId = computed(() => `${fieldId.value}-error`)
const describedBy = computed(() => {
  const ids: string[] = []
  if (props.error) ids.push(errorId.value)
  if (props.help) ids.push(helpId.value)
  return ids.length ? ids.join(' ') : undefined
})

function onInput(event: Event) {
  model.value = (event.target as HTMLInputElement).value
}

function onSelectChange(event: Event) {
  model.value = (event.target as HTMLSelectElement).value
}
</script>

<template>
  <div
    class="ui-field"
    :class="{ 'ui-field--invalid': Boolean(error), 'ui-field--disabled': disabled }"
  >
    <label class="ui-field__label" :for="fieldId">{{ label }}</label>
    <div v-if="type === 'select'" class="ui-field__select-wrap">
      <select
        :id="fieldId"
        class="ui-field__control ui-field__select"
        :value="model"
        :name="name"
        :disabled="disabled"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
        @change="onSelectChange"
      >
        <option
          v-for="option in options ?? []"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
        >
          {{ option.label }}
        </option>
      </select>
      <UiIcon name="chevron-down" class="ui-field__select-icon" />
    </div>
    <input
      v-else
      :id="fieldId"
      class="ui-field__control ui-field__input"
      :type="type"
      :value="model"
      :name="name"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :disabled="disabled"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      @input="onInput"
    />
    <span v-if="error" :id="errorId" class="ui-field__error" role="alert">
      <UiIcon name="alert" />
      <span>{{ error }}</span>
    </span>
    <span v-if="help" :id="helpId" class="ui-field__help">{{ help }}</span>
  </div>
</template>

<style scoped>
.ui-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.ui-field__label {
  color: var(--text-soft);
  font-size: 12px;
  font-weight: 550;
}

.ui-field__select-wrap {
  position: relative;
}

.ui-field__control {
  width: 100%;
  min-height: var(--control-h-lg);
  padding: 0 12px;
  border: 1px solid var(--border-control);
  border-radius: var(--radius-md);
  background: var(--composer-bg);
  color: var(--text);
  font-size: 13px;
  line-height: 1.3;
  transition:
    border-color var(--dur-fast) ease,
    box-shadow var(--dur-fast) ease,
    background var(--dur-fast) ease;
}

.ui-field__control::placeholder {
  color: var(--muted);
}

@media (hover: hover) and (pointer: fine) {
  .ui-field__control:not(:disabled):hover {
    border-color: var(--border-control-hover);
  }
}

.ui-field__control:focus,
.ui-field__control:focus-visible {
  outline: none;
  border-color: var(--focus);
  box-shadow: 0 0 0 3px var(--selection);
}

.ui-field__control[aria-invalid='true'] {
  border-color: var(--danger);
}

.ui-field__control:disabled {
  background: var(--disabled-bg);
  color: var(--disabled-fg);
  border-color: transparent;
  cursor: not-allowed;
}

.ui-field__select {
  padding-right: 32px;
  appearance: none;
  cursor: pointer;
}

.ui-field__select:disabled {
  cursor: not-allowed;
}

.ui-field__select-icon {
  position: absolute;
  top: 50%;
  right: 10px;
  width: 15px;
  height: 15px;
  color: var(--muted);
  transform: translateY(-50%);
  pointer-events: none;
}

.ui-field__help {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
}

.ui-field__error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  color: var(--danger);
  font-size: 12px;
  line-height: 1.45;
}

.ui-field__error :deep(.ui-icon) {
  width: 14px;
  height: 14px;
  margin-top: 1px;
}

@media (max-width: 759px) {
  .ui-field__control {
    font-size: 16px;
  }
}

@media (pointer: coarse) {
  .ui-field__control {
    min-height: var(--control-h-touch);
  }
}

@media (forced-colors: active) {
  .ui-field__control:focus,
  .ui-field__control:focus-visible {
    outline: 2px solid CanvasText;
  }
}
</style>
