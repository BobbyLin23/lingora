<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
  }>(),
  { icon: 'lock' },
)
</script>

<template>
  <div class="ui-locked-note">
    <UiIcon :name="icon" />
    <div><slot /></div>
  </div>
</template>

<style scoped>
.ui-locked-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 13px 14px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-xl);
  background: var(--card);
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.ui-locked-note > :deep(.ui-icon) {
  width: 16px;
  height: 16px;
  flex: none;
  margin-top: 1px;
}

.ui-locked-note :deep(b) {
  color: var(--text);
  font-weight: 550;
}
</style>
