<script setup lang="ts">
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from 'reka-ui'

withDefaults(
  defineProps<{
    text?: string
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
    delay?: number
    disabled?: boolean
  }>(),
  {
    side: 'top',
    align: 'center',
    delay: 180,
    disabled: false,
  },
)
</script>

<template>
  <TooltipProvider :delay-duration="delay" :ignore-non-keyboard-focus="true" :disabled="disabled">
    <TooltipRoot>
      <TooltipTrigger as-child>
        <slot name="trigger" />
      </TooltipTrigger>
      <TooltipPortal>
        <TooltipContent
          class="ui-tooltip"
          :side="side"
          :align="align"
          :side-offset="7"
          :collision-padding="8"
        >
          <slot>{{ text }}</slot>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<style>
.ui-tooltip {
  z-index: var(--z-tooltip);
  max-width: 18rem;
  padding: 5px 8px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--tooltip-bg);
  color: var(--tooltip-fg);
  box-shadow: var(--shadow-pop);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.3;
}

@media (prefers-reduced-motion: no-preference) {
  .ui-tooltip[data-state='delayed-open'],
  .ui-tooltip[data-state='instant-open'] {
    animation: ui-tooltip-in var(--dur-fast) ease;
  }
}

@keyframes ui-tooltip-in {
  from {
    opacity: 0;
    transform: translateY(3px);
  }

  to {
    opacity: 1;
    transform: none;
  }
}
</style>
