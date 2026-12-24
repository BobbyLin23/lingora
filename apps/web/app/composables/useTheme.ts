import { computed, ref } from 'vue'
import { announce } from './useLiveAnnouncer'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'lingora-theme'
const theme = ref<Theme>('dark')

let manual = false
let mediaQuery: MediaQueryList | null = null
let mediaHandler: ((event: MediaQueryListEvent) => void) | null = null

function readStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function applyTheme(next: Theme, options: { persist?: boolean; announceChange?: boolean } = {}) {
  theme.value = next
  if (typeof document === 'undefined') return

  const root = document.documentElement
  root.dataset.theme = next
  root.style.colorScheme = next

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = next === 'dark' ? '#0b1416' : '#f9fdf6'

  if (options.persist) {
    manual = true
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage can be unavailable in private or sandboxed contexts.
    }
  }

  if (options.announceChange) {
    announce(next === 'dark' ? 'Dark theme.' : 'Light theme.')
  }
}

export function initTheme() {
  if (typeof window === 'undefined') return

  const stored = readStoredTheme()
  if (stored) {
    manual = true
    applyTheme(stored)
  } else {
    manual = false
    const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false
    applyTheme(prefersLight ? 'light' : 'dark')
  }

  if (!mediaQuery) {
    mediaQuery = window.matchMedia?.('(prefers-color-scheme: light)') ?? null
    if (mediaQuery) {
      mediaHandler = (event) => {
        if (!manual) applyTheme(event.matches ? 'light' : 'dark')
      }
      mediaQuery.addEventListener('change', mediaHandler)
    }
  }
}

export function setTheme(next: Theme, options: { announceChange?: boolean } = {}) {
  applyTheme(next, {
    persist: true,
    announceChange: options.announceChange ?? true,
  })
}

export function toggleTheme() {
  applyTheme(theme.value === 'dark' ? 'light' : 'dark', {
    persist: true,
    announceChange: true,
  })
}

export function useTheme() {
  const isDark = computed(() => theme.value === 'dark')
  const toggleLabel = computed(() =>
    isDark.value ? 'Switch to light theme' : 'Switch to dark theme',
  )

  return {
    theme,
    isDark,
    toggleLabel,
    initTheme,
    setTheme,
    toggleTheme,
  }
}
