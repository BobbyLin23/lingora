<script lang="ts">
export interface UiMenuItem {
  key: string
  label: string
  icon?: string
  keycap?: string
  to?: string
  danger?: boolean
  separatorBefore?: boolean
  disabled?: boolean
}
</script>

<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'

withDefaults(
  defineProps<{
    items: UiMenuItem[]
    label?: string
    menuLabel?: string
    icon?: string
    align?: 'start' | 'center' | 'end'
    side?: 'top' | 'right' | 'bottom' | 'left'
    sideOffset?: number
    disabled?: boolean
  }>(),
  {
    label: 'More actions',
    icon: 'more',
    align: 'end',
    side: 'bottom',
    sideOffset: 6,
    disabled: false,
  },
)

const emit = defineEmits<{
  select: [item: UiMenuItem]
}>()

const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <DropdownMenuRoot v-model:open="open">
    <DropdownMenuTrigger as-child>
      <slot name="trigger">
        <UiIconButton :label="label" :icon="icon" :disabled="disabled" />
      </slot>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        class="ui-menu"
        :aria-label="menuLabel ?? label"
        :side="side"
        :side-offset="sideOffset"
        :align="align"
        :collision-padding="8"
      >
        <template v-for="item in items" :key="item.key">
          <DropdownMenuSeparator v-if="item.separatorBefore" class="ui-menu__sep" />
          <DropdownMenuItem
            v-if="item.to"
            as-child
            class="ui-menu__item"
            :class="{ 'is-danger': item.danger }"
            :disabled="item.disabled"
            @select="emit('select', item)"
          >
            <NuxtLink :to="item.to">
              <UiIcon v-if="item.icon" :name="item.icon" />
              <span>{{ item.label }}</span>
              <UiKeycap v-if="item.keycap" class="ui-menu__key">{{ item.keycap }}</UiKeycap>
            </NuxtLink>
          </DropdownMenuItem>
          <DropdownMenuItem
            v-else
            as="button"
            class="ui-menu__item"
            :class="{ 'is-danger': item.danger }"
            :disabled="item.disabled"
            @select="emit('select', item)"
          >
            <UiIcon v-if="item.icon" :name="item.icon" />
            <span>{{ item.label }}</span>
            <UiKeycap v-if="item.keycap" class="ui-menu__key">{{ item.keycap }}</UiKeycap>
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style>
.ui-menu {
  z-index: var(--z-menu);
  width: 242px;
  padding: 6px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  background: var(--menu-bg);
  box-shadow: var(--shadow-pop);
  outline: none;
}

.ui-menu__item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: var(--row-h);
  padding: 6px 9px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text);
  font-size: 13px;
  line-height: 1.3;
  text-align: left;
  text-decoration: none;
}

.ui-menu__item:hover {
  text-decoration: none;
}

.ui-menu__item .ui-icon {
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.ui-menu__item:focus-visible,
.ui-menu__item[data-highlighted] {
  background: var(--hover);
  outline-offset: -2px;
}

.ui-menu__item.is-danger {
  color: var(--danger);
}

.ui-menu__item.is-danger .ui-icon {
  color: var(--danger);
}

.ui-menu__item[data-disabled] {
  color: var(--faint);
  cursor: not-allowed;
}

.ui-menu__key {
  margin-left: auto;
}

.ui-menu__sep {
  height: 1px;
  margin: 5px 2px;
  background: var(--border);
}

@media (prefers-reduced-motion: no-preference) {
  .ui-menu[data-state='open'] {
    animation: ui-menu-in var(--dur-fast) ease;
  }
}

@keyframes ui-menu-in {
  from {
    opacity: 0;
    transform: translateY(-3px);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (pointer: coarse) {
  .ui-menu__item {
    min-height: var(--row-h-touch);
  }
}
</style>
