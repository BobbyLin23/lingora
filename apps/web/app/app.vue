<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

const { initTheme, toggleTheme } = useTheme()

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function hasOpenOverlay() {
  return Boolean(
    document.querySelector(
      '[role="dialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"], [role="tooltip"]',
    ),
  )
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key.toLowerCase() !== 't') return
  if (isTypingTarget(event.target) || hasOpenOverlay()) return
  event.preventDefault()
  toggleTheme()
}

onMounted(() => {
  initTheme()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <IconSprite />
  <NuxtPage />
  <UiLiveRegion />
</template>
