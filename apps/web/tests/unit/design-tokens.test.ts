import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  compositeOver,
  contrastRatio,
  isExcludedViolet,
  parseColor,
  type RGB,
} from '../helpers/color'

const css = readFileSync(new URL('../../app/assets/css/tokens.css', import.meta.url), 'utf8')

function themeBlock(theme: 'dark' | 'light') {
  const marker = `html[data-theme='${theme}'] {`
  const start = css.indexOf(marker)
  if (start === -1) throw new Error(`Missing ${theme} theme block`)
  const bodyStart = start + marker.length
  const end = css.indexOf('\n}', bodyStart)
  if (end === -1) throw new Error(`Unterminated ${theme} theme block`)
  const tokens: Record<string, string> = {}
  for (const line of css.slice(bodyStart, end).split('\n')) {
    const token = line.match(/^\s*(--[\w-]+):\s*([^;]+);/)
    if (token) tokens[token[1]] = token[2].trim()
  }
  return tokens
}

const dark = themeBlock('dark')
const light = themeBlock('light')

function color(tokens: Record<string, string>, name: string): RGB {
  const value = tokens[`--${name}`]
  if (!value) throw new Error(`Missing token --${name}`)
  return parseColor(value)
}

function worstOn(tokens: Record<string, string>, foreground: string, backgrounds: string[]) {
  const fg = color(tokens, foreground)
  return Math.min(...backgrounds.map((background) => contrastRatio(fg, color(tokens, background))))
}

describe('design tokens', () => {
  it('defines the same color token names in both themes', () => {
    const darkKeys = Object.keys(dark).sort()
    const lightKeys = Object.keys(light).sort()
    expect(darkKeys).toEqual(lightKeys)
    for (const token of [
      '--bg',
      '--surface',
      '--surface-2',
      '--text',
      '--text-soft',
      '--muted',
      '--faint',
      '--link',
      '--focus',
      '--border-control',
      '--primary-bg',
      '--primary-fg',
      '--success',
      '--warning',
      '--danger',
      '--selection',
      '--tooltip-bg',
      '--toast-bg',
    ]) {
      expect(dark[token]).toBeTruthy()
      expect(light[token]).toBeTruthy()
    }
  })

  it('passes text, control, focus, and status contrast in both themes', () => {
    for (const tokens of [dark, light]) {
      for (const token of ['text', 'text-soft', 'muted', 'faint', 'link']) {
        expect(worstOn(tokens, token, ['bg', 'surface', 'surface-2'])).toBeGreaterThanOrEqual(4.5)
      }
      expect(
        contrastRatio(color(tokens, 'focus'), color(tokens, 'surface')),
      ).toBeGreaterThanOrEqual(3)
      expect(
        worstOn(tokens, 'border-control', ['bg', 'surface', 'surface-2']),
      ).toBeGreaterThanOrEqual(3)
      expect(
        contrastRatio(color(tokens, 'primary-fg'), color(tokens, 'primary-bg')),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'primary-fg'), color(tokens, 'primary-hover')),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'primary-fg'), color(tokens, 'primary-active')),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'disabled-fg'), color(tokens, 'disabled-bg')),
      ).toBeGreaterThanOrEqual(4.5)
      for (const status of ['success', 'warning', 'danger', 'info']) {
        const tinted = compositeOver(color(tokens, `${status}-bg`), color(tokens, 'surface'))
        expect(contrastRatio(color(tokens, status), tinted)).toBeGreaterThanOrEqual(4.5)
      }
      const selection = compositeOver(color(tokens, 'selection'), color(tokens, 'surface'))
      expect(contrastRatio(color(tokens, 'text'), selection)).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'tooltip-fg'), color(tokens, 'tooltip-bg')),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'toast-fg'), color(tokens, 'toast-bg')),
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrastRatio(color(tokens, 'chart-4'), color(tokens, 'surface')),
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('contains no violet, purple, or magenta hue in either theme', () => {
    for (const tokens of [dark, light]) {
      for (const [name, value] of Object.entries(tokens)) {
        if (!value.startsWith('#') && !value.startsWith('rgb')) continue
        expect(isExcludedViolet(parseColor(value)), `${name} (${value})`).toBe(false)
      }
    }
  })
})
