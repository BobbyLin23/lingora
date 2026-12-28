<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted } from 'vue'

const { initTheme, toggleTheme } = useTheme()
const router = useRouter()
let removeAfterEach: (() => void) | undefined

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
  removeAfterEach = router.afterEach((to, from) => {
    if (!from.matched.length || to.path === from.path) return
    nextTick(() => {
      const heading = document.querySelector<HTMLElement>('#main h1, main h1')
      if (!heading) return
      const title = heading.textContent?.replace(/\s+/g, ' ').trim() || to.path
      document.title = `${title} · Lingora`
      heading.focus()
      announce(title)
    })
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  removeAfterEach?.()
})
</script>

<template>
  <IconSprite />
  <NuxtPage />
  <UiLiveRegion />
</template>
