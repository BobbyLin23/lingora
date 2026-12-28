<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type WorkspaceDestination = 'home' | 'library' | 'review' | 'insights'

const activeDestination = defineModel<WorkspaceDestination>('activeDestination', {
  default: 'library',
})

const props = withDefaults(
  defineProps<{
    contextTitle?: string
    contextIcon?: string
    dueCount?: number
    doneCount?: number
    dayLabel?: string
    reader?: boolean
  }>(),
  {
    contextTitle: 'When manual checks break down',
    contextIcon: 'file',
    dueCount: 1,
    doneCount: 0,
    dayLabel: 'Day 2',
    reader: false,
  },
)

const emit = defineEmits<{
  openPhrase: []
}>()

const destinations = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'library', label: 'Library', icon: 'library' },
  { id: 'review', label: 'Review', icon: 'review' },
  { id: 'insights', label: 'Insights', icon: 'chart' },
] as const

const { isDark, toggleLabel, toggleTheme } = useTheme()

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const drawerOpen = ref(false)
const isDesktop = ref(
  typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
)
const sidebarRef = ref<HTMLElement | null>(null)
let drawerTrigger: HTMLElement | null = null
let desktopQuery: MediaQueryList | null = null

const menuItems = computed(() => [
  {
    key: 'theme',
    label: toggleLabel.value,
    icon: isDark.value ? 'sun' : 'moon',
    keycap: 'T',
  },
  {
    key: 'design-system',
    label: 'Open design system',
    icon: 'book',
    to: '/design-system',
    separatorBefore: true,
  },
  {
    key: 'start',
    label: 'Back to start page',
    icon: 'arrow-left',
    to: '/',
  },
])

function labelFor(id: WorkspaceDestination) {
  return destinations.find((item) => item.id === id)?.label ?? id
}

function destinationLabel(id: (typeof destinations)[number]['id']) {
  return id === 'review' && props.dueCount > 0 ? `Review, ${props.dueCount} due` : labelFor(id)
}

function selectDestination(id: WorkspaceDestination) {
  if (activeDestination.value === id) return
  activeDestination.value = id
  announce(`${labelFor(id)} selected.`)
}

function selectFromSidebar(id: WorkspaceDestination) {
  if (drawerOpen.value) closeDrawer()
  selectDestination(id)
}

function openSavedPhrase() {
  if (drawerOpen.value) closeDrawer()
  if (activeDestination.value !== 'library') {
    activeDestination.value = 'library'
    announce('Library selected.')
  }
  emit('openPhrase')
}

function onMenuSelect(item: { key: string }) {
  if (item.key === 'theme') toggleTheme()
}

function openDrawer(event?: Event) {
  if (event?.currentTarget instanceof HTMLElement) drawerTrigger = event.currentTarget
  drawerOpen.value = true
  nextTick(() => {
    sidebarRef.value?.querySelector<HTMLElement>('[data-drawer-close]')?.focus()
  })
}

function closeDrawer() {
  if (!drawerOpen.value) return
  drawerOpen.value = false
  const trigger = drawerTrigger
  drawerTrigger = null
  nextTick(() => trigger?.focus())
}

function visibleFocusable(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).find((element) => {
    if (isDesktop.value && element.hasAttribute('data-drawer-close')) return false
    return element.getClientRects().length > 0
  })
}

function closeDrawerForDesktop() {
  if (!drawerOpen.value) return
  const focused = document.activeElement
  const shouldRestoreFocus =
    focused === document.body ||
    focused === document.documentElement ||
    (focused instanceof HTMLElement && Boolean(sidebarRef.value?.contains(focused)))
  drawerOpen.value = false
  drawerTrigger = null
  if (!shouldRestoreFocus) return
  nextTick(() => {
    if (
      focused instanceof HTMLElement &&
      focused !== document.body &&
      focused !== document.documentElement &&
      !focused.hasAttribute('data-drawer-close') &&
      focused.getClientRects().length > 0 &&
      sidebarRef.value?.contains(focused)
    ) {
      return
    }
    if (sidebarRef.value) visibleFocusable(sidebarRef.value)?.focus()
  })
}

function isInFloatingOverlay() {
  const element = document.activeElement
  if (!element) return false
  if (element.closest('[role="menu"], [role="listbox"], [role="tooltip"]')) return true
  const dialog = element.closest('[role="dialog"]')
  return Boolean(dialog && !sidebarRef.value?.contains(dialog))
}

function onDrawerKeydown(event: KeyboardEvent) {
  if (!drawerOpen.value || isInFloatingOverlay()) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeDrawer()
    return
  }
  if (event.key !== 'Tab') return

  const sidebar = sidebarRef.value
  if (!sidebar) return
  const focusable = Array.from(sidebar.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => element.getClientRects().length > 0,
  )

  const first = focusable.at(0)
  const last = focusable.at(-1)
  if (!first || !last) {
    event.preventDefault()
    return
  }

  const active = document.activeElement

  if (event.shiftKey) {
    if (active === first || !sidebar.contains(active)) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last || !sidebar.contains(active)) {
    event.preventDefault()
    first.focus()
  }
}

function onDesktopChange(event: MediaQueryList | MediaQueryListEvent) {
  isDesktop.value = event.matches
  if (event.matches) closeDrawerForDesktop()
}

watch(drawerOpen, (isOpen) => {
  if (typeof document === 'undefined') return
  if (isOpen) document.addEventListener('keydown', onDrawerKeydown)
  else document.removeEventListener('keydown', onDrawerKeydown)
})

onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = desktopQuery.matches
  desktopQuery.addEventListener('change', onDesktopChange)
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', onDrawerKeydown)
  }
  desktopQuery?.removeEventListener('change', onDesktopChange)
})
</script>

<template>
  <div class="workspace-shell" :class="{ 'is-drawer-open': drawerOpen }">
    <a class="shell-skip-link" href="#main" :inert="drawerOpen || undefined">
      Skip to main content
    </a>

    <aside class="shell-rail" aria-label="Destinations" :inert="drawerOpen || undefined">
      <NuxtLink class="shell-rail__brand" to="/" aria-label="Lingora start page">
        <UiBrandMark :size="24" />
      </NuxtLink>
      <nav class="shell-rail__nav" aria-label="Primary">
        <UiTooltip
          v-for="item in destinations"
          :key="item.id"
          :text="destinationLabel(item.id)"
          side="right"
          :delay="180"
        >
          <template #trigger>
            <button
              type="button"
              class="shell-rail__item"
              :aria-label="destinationLabel(item.id)"
              :aria-current="activeDestination === item.id ? 'page' : undefined"
              @click="selectDestination(item.id)"
            >
              <UiIcon :name="item.icon" />
              <span
                v-if="item.id === 'review' && dueCount > 0"
                class="shell-rail__dot"
                aria-hidden="true"
              />
            </button>
          </template>
        </UiTooltip>
      </nav>
      <span class="shell-rail__spacer" />
      <UiMenu
        :items="menuItems"
        label="Account menu"
        align="start"
        side="right"
        @select="onMenuSelect"
      >
        <template #trigger>
          <button type="button" class="shell-avatar" aria-label="Account menu">B</button>
        </template>
      </UiMenu>
    </aside>

    <aside
      id="sidebar"
      ref="sidebarRef"
      class="shell-sidebar"
      :role="drawerOpen ? 'dialog' : undefined"
      :aria-modal="drawerOpen ? 'true' : undefined"
      :inert="!isDesktop && !drawerOpen ? true : undefined"
      aria-label="Workspace sidebar"
    >
      <div class="shell-sidebar__head">
        <span class="shell-sidebar__brand">
          <UiBrandMark :size="18" />
          <span>Lingora</span>
        </span>
        <button
          type="button"
          class="shell-sidebar__close"
          aria-label="Close sidebar"
          data-drawer-close
          @click="closeDrawer"
        >
          <UiIcon name="x" />
        </button>
      </div>

      <div class="shell-sidebar__status">
        <span><b>{{ dueCount }}</b> due</span>
        <span><b>{{ doneCount }}</b> done</span>
        <span class="shell-sidebar__day">{{ dayLabel }}</span>
      </div>

      <div class="shell-sidebar__scroll">
        <div class="shell-sidebar__group">
          <p class="shell-sidebar__label"><UiIcon name="review" />Review</p>
          <button
            type="button"
            class="shell-sidebar__row"
            :class="{ 'is-active': activeDestination === 'review' }"
            @click="selectFromSidebar('review')"
          >
            <UiDot v-if="dueCount > 0" status="due" class="shell-sidebar__row-dot" />
            <span class="shell-sidebar__row-text">
              Written review
              <small>{{ dueCount }} due · A million thank-you notes</small>
            </span>
          </button>
        </div>

        <div class="shell-sidebar__group">
          <p class="shell-sidebar__label"><UiIcon name="book" />Library</p>
          <button
            v-if="activeDestination !== 'review'"
            type="button"
            class="shell-sidebar__row"
            :class="{ 'is-active': activeDestination === 'library' }"
            @click="selectFromSidebar('library')"
          >
            <span class="shell-sidebar__row-text">
              When manual checks break down
              <small>Engineering notes · 1 min read</small>
            </span>
          </button>
          <div v-else class="shell-sidebar__row shell-sidebar__row--locked">
            <UiIcon name="lock" />
            <span class="shell-sidebar__row-text">
              Source hidden during review
              <small>Reopens after you finish</small>
            </span>
          </div>
        </div>

        <div class="shell-sidebar__group">
          <p class="shell-sidebar__label"><UiIcon name="bookmark" />Saved</p>
          <button
            v-if="activeDestination !== 'review'"
            type="button"
            class="shell-sidebar__row"
            @click="openSavedPhrase"
          >
            <UiDot status="saved" class="shell-sidebar__row-dot" />
            <span class="shell-sidebar__row-text">
              at scale
              <small>Saved phrase · open in article</small>
            </span>
          </button>
          <p v-else class="shell-sidebar__note">
            Your saved phrase, source, and yesterday’s Tutor notes stay hidden until this review is
            done.
          </p>
        </div>
      </div>

      <div class="shell-sidebar__footer">
        <span class="shell-avatar shell-avatar--sidebar" aria-hidden="true">B</span>
        <span class="shell-sidebar__user">
          <span class="shell-sidebar__name">Bobby</span>
          <span class="shell-sidebar__workspace">Personal workspace</span>
        </span>
        <UiMenu
          :items="menuItems"
          label="More workspace actions"
          align="start"
          side="top"
          @select="onMenuSelect"
        />
      </div>
    </aside>

    <div class="shell-main" :inert="drawerOpen || undefined">
      <header class="shell-topbar">
        <UiIconButton
          class="shell-topbar__toggle"
          :label="drawerOpen ? 'Close sidebar' : 'Open sidebar'"
          icon="panel-left"
          aria-controls="sidebar"
          :aria-expanded="drawerOpen ? 'true' : 'false'"
          @click="openDrawer"
        />
        <span class="shell-topbar__icon" aria-hidden="true">
          <UiIcon :name="contextIcon" />
        </span>
        <span class="shell-topbar__title">{{ contextTitle }}</span>
        <span class="shell-topbar__chip">
          <UiIcon name="folder" size="sm" />
          Personal workspace
        </span>
        <div class="shell-topbar__actions">
          <UiTooltip :text="toggleLabel" side="bottom">
            <template #trigger>
              <UiIconButton
                :label="toggleLabel"
                :icon="isDark ? 'sun' : 'moon'"
                @click="toggleTheme"
              />
            </template>
          </UiTooltip>
          <UiMenu :items="menuItems" label="More actions" @select="onMenuSelect" />
        </div>
      </header>

      <main id="main" class="shell-screen" :class="{ 'is-reader': reader }" tabindex="-1">
        <slot />
      </main>
    </div>

    <nav class="shell-bottom" aria-label="Primary" :inert="drawerOpen || undefined">
      <button
        v-for="item in destinations"
        :key="item.id"
        type="button"
        class="shell-bottom__tab"
        :aria-label="destinationLabel(item.id)"
        :aria-current="activeDestination === item.id ? 'page' : undefined"
        @click="selectDestination(item.id)"
      >
        <UiIcon :name="item.icon" />
        <span>{{ item.label }}</span>
        <span
          v-if="item.id === 'review' && dueCount > 0"
          class="shell-bottom__dot"
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        class="shell-bottom__tab"
        aria-controls="sidebar"
        :aria-expanded="drawerOpen ? 'true' : 'false'"
        @click="openDrawer"
      >
        <UiIcon name="more" />
        <span>More</span>
      </button>
    </nav>

    <button
      v-if="drawerOpen"
      type="button"
      class="shell-backdrop"
      aria-label="Close sidebar"
      tabindex="-1"
      @click="closeDrawer"
    />
  </div>
</template>

<style scoped>
.workspace-shell {
  position: relative;
  display: grid;
  grid-template-columns: var(--rail-w) var(--sidebar-w) minmax(0, 1fr);
  grid-template-areas: 'rail sidebar main';
  width: 100%;
  height: 100dvh;
  min-height: 100dvh;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
}

.shell-skip-link {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 200;
  padding: 8px 12px;
  border: 1px solid var(--border-control);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 550;
  transform: translateY(-200%);
}

.shell-skip-link:focus-visible {
  transform: none;
}

.shell-rail {
  grid-area: rail;
  z-index: var(--z-rail);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-height: 0;
  padding: 8px 0 10px;
  padding-left: env(safe-area-inset-left, 0px);
  border-right: 1px solid var(--border);
  background: var(--rail);
  overflow-y: auto;
}

.shell-rail__brand {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  margin-bottom: 4px;
  border-radius: var(--radius-lg);
  color: var(--text);
  text-decoration: none;
}

.shell-rail__brand:hover {
  text-decoration: none;
}

.shell-rail__nav {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex: none;
}

.shell-rail__item {
  position: relative;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--muted);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.shell-rail__item :deep(.ui-icon) {
  width: 20px;
  height: 20px;
}

@media (hover: hover) and (pointer: fine) {
  .shell-rail__item:hover,
  .shell-rail__brand:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.shell-rail__item[aria-current='page'] {
  background: var(--active);
  color: var(--text);
}

.shell-rail__dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--link);
  box-shadow: 0 0 0 2px var(--rail);
}

.shell-rail__spacer {
  flex: 1;
  min-height: 8px;
}

.shell-avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  background: var(--avatar-bg);
  color: var(--avatar-fg);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}

@media (hover: hover) and (pointer: fine) {
  .shell-avatar:hover {
    background: var(--hover);
  }
}

.shell-sidebar {
  grid-area: sidebar;
  z-index: var(--z-sidebar);
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--border);
  background: var(--surface);
}

.shell-sidebar__head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: none;
  height: var(--topbar-h);
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--border);
}

.shell-sidebar__brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--text);
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.2;
}

.shell-sidebar__close {
  display: none;
  place-items: center;
  flex: none;
  width: var(--icon-btn);
  height: var(--icon-btn);
  margin-left: auto;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}

.shell-sidebar__close :deep(.ui-icon) {
  width: 18px;
  height: 18px;
}

@media (hover: hover) and (pointer: fine) {
  .shell-sidebar__close:hover {
    background: var(--hover);
    color: var(--text);
  }
}

.shell-sidebar__status {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  padding: 9px 12px 3px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}

.shell-sidebar__status b {
  color: var(--text);
  font-weight: 600;
}

.shell-sidebar__day {
  margin-left: auto;
  color: var(--faint);
}

.shell-sidebar__scroll {
  flex: 1;
  min-height: 0;
  padding: 4px 6px 10px;
  overflow-y: auto;
}

.shell-sidebar__label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 12px 6px 5px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
}

.shell-sidebar__group:first-child .shell-sidebar__label {
  margin-top: 4px;
}

.shell-sidebar__label::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border);
}

.shell-sidebar__label :deep(.ui-icon) {
  width: 13px;
  height: 13px;
}

.shell-sidebar__row {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  width: 100%;
  min-height: var(--row-h);
  padding: 6px 7px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  line-height: 1.3;
  text-align: left;
  transition: background var(--dur-fast) ease;
}

.shell-sidebar__row :deep(.ui-dot) {
  margin-top: 4px;
}

.shell-sidebar__row-text {
  min-width: 0;
  flex: 1;
}

.shell-sidebar__row small {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.35;
}

@media (hover: hover) and (pointer: fine) {
  .shell-sidebar__row:not(.is-active):hover {
    background: var(--hover);
  }
}

.shell-sidebar__row.is-active {
  background: var(--active);
}

.shell-sidebar__row--locked {
  color: var(--muted);
  cursor: default;
}

.shell-sidebar__row--locked :deep(.ui-icon) {
  width: 14px;
  height: 14px;
  flex: none;
  margin-top: 1px;
  color: var(--muted);
}

.shell-sidebar__note {
  margin: 4px 6px 0;
  padding: 9px 10px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-lg);
  background: var(--card);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
}

.shell-sidebar__footer {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  min-height: 54px;
  padding: 8px 8px 8px 10px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--border);
}

.shell-avatar--sidebar {
  width: 30px;
  height: 30px;
}

.shell-sidebar__user {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.shell-sidebar__name {
  overflow: hidden;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shell-sidebar__workspace {
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shell-main {
  grid-area: main;
  z-index: var(--z-topbar);
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--bg);
}

.shell-topbar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
  height: var(--topbar-h);
  padding: 0 8px 0 10px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.shell-topbar__toggle {
  display: none;
}

.shell-topbar__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--muted);
}

.shell-topbar__icon :deep(.ui-icon) {
  width: 13px;
  height: 13px;
}

.shell-topbar__title {
  min-width: 0;
  overflow: hidden;
  font-size: 12.5px;
  font-weight: var(--fw-label);
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shell-topbar__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 26px;
  margin-left: auto;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--muted);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
}

.shell-topbar__chip :deep(.ui-icon) {
  width: 13px;
  height: 13px;
}

.shell-topbar__actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
  margin-left: 4px;
}

.shell-screen {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.shell-bottom {
  display: none;
  grid-area: bottom;
  z-index: var(--z-bottomnav);
  align-items: stretch;
  justify-content: space-around;
  gap: 2px;
  padding: 4px 5px calc(4px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.shell-bottom__tab {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  min-height: 48px;
  padding: 4px 2px;
  border: 0;
  border-radius: var(--radius-lg);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
}

.shell-bottom__tab :deep(.ui-icon) {
  width: 19px;
  height: 19px;
}

.shell-bottom__tab[aria-current='page'] {
  background: var(--active);
  color: var(--text);
}

.shell-bottom__dot {
  position: absolute;
  top: 6px;
  left: 50%;
  width: 6px;
  height: 6px;
  margin-left: 7px;
  border-radius: var(--radius-full);
  background: var(--link);
  box-shadow: 0 0 0 2px var(--surface);
}

.shell-backdrop {
  display: none;
}

@media (max-width: 1023px) {
  .workspace-shell {
    grid-template-columns: var(--rail-w) minmax(0, 1fr);
    grid-template-areas: 'rail main';
  }

  .shell-sidebar {
    position: absolute;
    inset: 0 auto 0 var(--rail-w);
    z-index: var(--z-drawer);
    width: var(--sidebar-w);
    border-right: 1px solid var(--border-strong);
    box-shadow: var(--shadow-pop);
    visibility: hidden;
    transform: translateX(calc(-100% - 56px));
    transition:
      transform var(--dur-base) var(--ease-standard),
      visibility 0s linear var(--dur-base);
  }

  .workspace-shell.is-drawer-open .shell-sidebar {
    visibility: visible;
    transform: translateX(0);
    transition:
      transform var(--dur-base) var(--ease-standard),
      visibility 0s;
  }

  .shell-sidebar__close {
    display: grid;
  }

  .shell-topbar__toggle {
    display: grid;
  }

  .shell-backdrop {
    position: absolute;
    inset: 0;
    z-index: var(--z-backdrop);
    display: block;
    padding: 0;
    border: 0;
    background: var(--scrim);
    cursor: default;
  }

  .shell-backdrop:focus-visible {
    outline: none;
  }
}

@media (min-width: 1024px) {
  .shell-backdrop {
    display: none !important;
  }
}

@media (max-width: 759px) {
  .workspace-shell {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas:
      'main'
      'bottom';
  }

  .shell-rail {
    display: none;
  }

  .shell-sidebar {
    inset-inline-start: 0;
    width: var(--drawer-w);
  }

  .shell-topbar__chip {
    display: none;
  }

  .shell-topbar__actions {
    margin-left: auto;
  }

  .shell-bottom {
    display: flex;
  }
}

@media (min-width: 1200px) {
  .shell-screen.is-reader {
    overflow: hidden;
  }
}

@media (pointer: coarse) {
  .shell-rail__brand,
  .shell-rail__item,
  .shell-avatar {
    width: var(--control-h-touch);
    height: var(--control-h-touch);
  }

  .shell-avatar--sidebar {
    width: 30px;
    height: 30px;
  }

  .shell-sidebar__close {
    width: var(--icon-btn-touch);
    height: var(--icon-btn-touch);
  }

  .shell-sidebar__row {
    min-height: var(--row-h-touch);
  }
}
</style>
