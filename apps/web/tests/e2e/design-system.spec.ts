import { expect, test } from '@playwright/test'
import {
  compositeOver,
  contrastRatio,
  isExcludedViolet,
  parseColor,
  type RGB,
} from '../helpers/color'

const themeTokens = [
  'bg',
  'surface',
  'surface-2',
  'text',
  'text-soft',
  'muted',
  'faint',
  'link',
  'focus',
  'border-control',
  'primary-bg',
  'primary-fg',
  'primary-hover',
  'primary-active',
  'disabled-bg',
  'disabled-fg',
  'success',
  'success-bg',
  'warning',
  'warning-bg',
  'danger',
  'danger-bg',
  'info',
  'info-bg',
  'selection',
  'tooltip-bg',
  'tooltip-fg',
  'toast-bg',
  'toast-fg',
  'chart-4',
] as const

async function computedTokens(page: import('@playwright/test').Page) {
  return page.evaluate(
    (names) => {
      const style = getComputedStyle(document.documentElement)
      return Object.fromEntries(
        names.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]),
      )
    },
    [...themeTokens],
  )
}

function tokenColor(tokens: Record<string, string>, name: string): RGB {
  const value = tokens[name]
  if (!value) throw new Error(`Missing computed token --${name}`)
  return parseColor(value)
}

async function tokenContrastFailures(page: import('@playwright/test').Page) {
  const tokens = await computedTokens(page)
  const failures: string[] = []
  const check = (label: string, foreground: RGB, background: RGB, minimum: number) => {
    const ratio = contrastRatio(foreground, background)
    if (ratio < minimum) {
      failures.push(`${label}: ${ratio.toFixed(2)} < ${minimum}`)
    }
  }

  for (const token of ['text', 'text-soft', 'muted', 'faint', 'link']) {
    for (const background of ['bg', 'surface', 'surface-2']) {
      check(
        `${token} on ${background}`,
        tokenColor(tokens, token),
        tokenColor(tokens, background),
        4.5,
      )
    }
  }
  for (const background of ['bg', 'surface', 'surface-2']) {
    check(
      `border-control on ${background}`,
      tokenColor(tokens, 'border-control'),
      tokenColor(tokens, background),
      3,
    )
  }
  check('focus on surface', tokenColor(tokens, 'focus'), tokenColor(tokens, 'surface'), 3)
  for (const background of ['primary-bg', 'primary-hover', 'primary-active']) {
    check(
      `primary-fg on ${background}`,
      tokenColor(tokens, 'primary-fg'),
      tokenColor(tokens, background),
      4.5,
    )
  }
  check(
    'disabled-fg on disabled-bg',
    tokenColor(tokens, 'disabled-fg'),
    tokenColor(tokens, 'disabled-bg'),
    4.5,
  )
  for (const status of ['success', 'warning', 'danger', 'info']) {
    const tinted = compositeOver(tokenColor(tokens, `${status}-bg`), tokenColor(tokens, 'surface'))
    check(`${status} on tinted surface`, tokenColor(tokens, status), tinted, 4.5)
  }
  const selection = compositeOver(tokenColor(tokens, 'selection'), tokenColor(tokens, 'surface'))
  check('text on selection over surface', tokenColor(tokens, 'text'), selection, 4.5)
  check(
    'tooltip-fg on tooltip-bg',
    tokenColor(tokens, 'tooltip-fg'),
    tokenColor(tokens, 'tooltip-bg'),
    4.5,
  )
  check('toast-fg on toast-bg', tokenColor(tokens, 'toast-fg'), tokenColor(tokens, 'toast-bg'), 4.5)
  check('chart-4 on surface', tokenColor(tokens, 'chart-4'), tokenColor(tokens, 'surface'), 3)
  return failures
}

async function violetColors(page: import('@playwright/test').Page) {
  const samples = await page.evaluate(() => {
    const properties = [
      'color',
      'background-color',
      'border-top-color',
      'border-right-color',
      'border-bottom-color',
      'border-left-color',
      'outline-color',
      'fill',
      'stroke',
      'accent-color',
    ] as const
    const samples: Array<{ property: string; value: string; element: string }> = []
    for (const element of document.querySelectorAll('*')) {
      if (element.closest('defs')) continue
      const style = getComputedStyle(element)
      const isVisible = (element as HTMLElement).getClientRects().length > 0
      if (!isVisible) continue
      for (const property of properties) {
        const value = style.getPropertyValue(property)
        if (!value || value === 'none' || value === 'transparent') continue
        samples.push({
          property,
          value,
          element: `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''}`,
        })
      }
    }
    return samples
  })
  return samples.filter((sample) => {
    try {
      return isExcludedViolet(parseColor(sample.value))
    } catch {
      return false
    }
  })
}

test.describe('design system theme', () => {
  test('resolves system theme, persists manual choice, and toggles with button and T', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/design-system')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f9fdf6')
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
    const appearanceOptions = page.getByRole('group', { name: 'Appearance' }).getByRole('button')
    await expect(appearanceOptions.nth(1)).toHaveAttribute('aria-pressed', 'true')

    await page.getByTestId('theme-toggle').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0b1416')
    await expect(page.getByRole('status')).toHaveText('Dark theme.')
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible()
    await expect(appearanceOptions.nth(0)).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    await page.getByRole('heading', { name: 'Accessible tokens and UI primitives' }).click()
    await page.keyboard.press('t')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('status')).toHaveText('Light theme.')

    const search = page.getByRole('searchbox', { name: 'Search saved phrases' })
    await search.click()
    await page.keyboard.press('t')
    await expect(search).toHaveValue('t')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    await page.evaluate(() => localStorage.removeItem('lingora-theme'))
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })
})

test.describe('design system keyboard and focus', () => {
  test('shows focus rings, exposes all segmented stops, and supports menu and tooltip keys', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/design-system')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
    const skipRing = await skipLink.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        style: style.outlineStyle,
        width: style.outlineWidth,
        color: style.outlineColor,
      }
    })
    expect(skipRing.style).toBe('solid')
    expect(skipRing.width).toBe('2px')
    expect(await violetColors(page)).toEqual([])

    const toggle = page.getByTestId('theme-toggle')
    await toggle.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()
    const toggleRing = await toggle.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        style: style.outlineStyle,
        width: style.outlineWidth,
        color: style.outlineColor,
        focusToken: getComputedStyle(document.documentElement).getPropertyValue('--focus').trim(),
      }
    })
    expect(toggleRing.style).toBe('solid')
    expect(toggleRing.width).toBe('2px')
    expect(parseColor(toggleRing.color)).toEqual(parseColor(toggleRing.focusToken))

    const segments = page.getByRole('group', { name: 'Tutor mode' }).getByRole('button')
    await expect(segments).toHaveCount(3)
    for (let index = 0; index < 3; index += 1) {
      expect(
        await segments.nth(index).evaluate((element) => (element as HTMLElement).tabIndex),
      ).toBe(0)
    }
    await segments.nth(0).focus()
    await page.keyboard.press('Tab')
    await expect(segments.nth(1)).toBeFocused()
    await page.keyboard.press('Space')
    await expect(segments.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(segments.nth(0)).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByText('Suggest. Tutor offers a next step')).toBeVisible()

    const menuTrigger = page.getByRole('button', { name: 'More actions' })
    await menuTrigger.focus()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('menu', { name: 'More actions' })
    await expect(menu).toBeVisible()
    const items = menu.getByRole('menuitem')
    await expect(items).toHaveCount(4)
    await expect(menu.getByRole('separator')).toHaveCount(1)
    await expect(items.nth(0)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(items.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(items.nth(3)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(items.nth(0)).toBeFocused()

    const themeBefore = await page.locator('html').getAttribute('data-theme')
    await page.keyboard.press('t')
    await expect(page.locator('html')).toHaveAttribute('data-theme', themeBefore ?? 'dark')
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(menuTrigger).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    const tooltipTrigger = page.getByRole('button', { name: 'Saved and settings' })
    await expect(tooltipTrigger).toBeFocused()
    const tooltip = page.locator('.ui-tooltip')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toContainText('Saved and settings')
    await expect(page.getByRole('tooltip')).toHaveText('Saved and settings')
    await expect(tooltipTrigger).toHaveAttribute('aria-describedby', /.+/)
    const tooltipStyle = await tooltip.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        background: style.backgroundColor,
        padding: style.padding,
        borderRadius: style.borderRadius,
        zIndex: style.zIndex,
      }
    })
    expect(tooltipStyle.background).not.toBe('rgba(0, 0, 0, 0)')
    expect(tooltipStyle.padding).toBe('5px 8px')
    expect(tooltipStyle.borderRadius).toBe('7px')
    expect(Number(tooltipStyle.zIndex)).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await expect(tooltipTrigger).toBeFocused()

    await tooltipTrigger.hover()
    await expect(tooltip).toBeVisible()
    await page.mouse.move(5, 5)
    await expect(tooltip).toBeHidden()
  })

  test('restores focus and traps Tab in the More sheet and confirmation dialog', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/design-system')

    const openSheet = page.getByTestId('open-sheet')
    await openSheet.click()
    const sheet = page.getByRole('dialog', { name: 'More' })
    await expect(sheet).toBeVisible()
    await expect(sheet).toHaveAttribute('aria-modal', 'true')
    const close = sheet.getByRole('button', { name: 'Close' })
    await expect(close).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    expect(await sheet.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    for (let index = 0; index < 8; index += 1) {
      await page.keyboard.press('Tab')
      expect(await sheet.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(openSheet).toBeFocused()

    await openSheet.click()
    await expect(sheet).toBeVisible()
    await page.locator('.ui-sheet__backdrop').click({ position: { x: 5, y: 5 } })
    await expect(sheet).toBeHidden()
    await expect(openSheet).toBeFocused()

    const openDialog = page.getByTestId('open-dialog')
    await openDialog.click()
    const dialog = page.getByRole('dialog', { name: 'Delete all local history?' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    const cancel = dialog.getByRole('button', { name: 'Cancel' })
    await expect(cancel).toBeFocused()
    const describedBy = await dialog.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    await expect(page.locator(`#${describedBy}`)).toContainText(
      'Attempts, drafts, and saved phrases will be removed from this device.',
    )
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Delete history' })).toBeFocused()
    for (let index = 0; index < 5; index += 1) {
      await page.keyboard.press('Tab')
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(
        true,
      )
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(openDialog).toBeFocused()
  })

  test('composer keeps drafts, handles Enter and Shift+Enter, hints, and failures', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/design-system')
    const composer = page.locator('.ui-composer-wrap')
    const textarea = composer.getByRole('textbox', { name: 'Your advice' })
    const send = composer.locator('.ui-send-btn')
    const hintCard = composer.locator('.hint-card')

    await expect(send).toBeDisabled()
    await textarea.click()
    await textarea.fill('Line one')
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.type('Line two')
    await expect(textarea).toHaveValue('Line one\nLine two')
    const grownHeight = await textarea.evaluate((element) => element.getBoundingClientRect().height)
    expect(grownHeight).toBeGreaterThan(48)
    await expect(composer.getByText('Draft saved')).toBeVisible()
    await expect(send).toBeEnabled()

    await textarea.fill('Independent answer')
    await page.keyboard.press('Enter')
    await expect(send).toHaveAttribute('aria-busy', 'true')
    await expect(send).toBeDisabled()
    await expect(page.getByRole('status')).toHaveText('Sending draft.')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('status')).toHaveText('Draft submitted.', { timeout: 2000 })
    await expect(textarea).toHaveValue('')
    await expect(send).toBeDisabled()

    await composer.getByRole('button', { name: 'Hint' }).click()
    await expect(composer.locator('.ui-composer__hint-used')).toHaveText('Hint used')
    await expect(hintCard).toContainText('Hint used · Assisted attempt')
    await expect(page.getByRole('status')).toHaveText(
      'Hint recorded. This attempt is now assisted.',
    )

    await page.getByRole('checkbox', { name: 'Force request failure on submit' }).check()
    await textarea.fill('Keep this draft')
    await page.keyboard.press('Enter')
    const alert = composer.getByRole('alert')
    await expect(alert).toContainText('Tutor unavailable. Your draft is safe. Nothing was scored.')
    await expect(textarea).toHaveValue('Keep this draft')
    await expect(send).toHaveAttribute('aria-label', 'Retry')
    await expect(send).toBeEnabled()
    await expect(page.getByRole('status')).toHaveText(
      'Tutor unavailable. Your draft is safe. Nothing was scored.',
    )

    await page.getByRole('checkbox', { name: 'Force request failure on submit' }).uncheck()
    await send.click()
    await expect(composer.getByRole('alert')).toHaveCount(0)
    await expect(page.getByRole('status')).toHaveText('Draft submitted.', { timeout: 2000 })
    await expect(textarea).toHaveValue('')

    await composer.getByRole('button', { name: 'Skip for now' }).click()
    await expect(page.getByRole('status')).toHaveText(
      'Review skipped. Draft kept; review stays due.',
    )
  })
})

test.describe('design system contrast', () => {
  test('passes contrast and violet checks in dark and light themes', async ({ page }) => {
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/design-system')
      await page.evaluate(() => localStorage.removeItem('lingora-theme'))
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
      expect(await tokenContrastFailures(page), `${scheme} token contrast`).toEqual([])
      expect(await violetColors(page), `${scheme} violet colors`).toEqual([])

      const toggle = page.getByRole('button', {
        name: scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
      })
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      const ring = await toggle.evaluate((element) => {
        const style = getComputedStyle(element)
        const root = getComputedStyle(document.documentElement)
        return {
          style: style.outlineStyle,
          width: style.outlineWidth,
          color: style.outlineColor,
          surface: root.getPropertyValue('--surface').trim(),
          focus: root.getPropertyValue('--focus').trim(),
        }
      })
      expect(ring.style).toBe('solid')
      expect(ring.width).toBe('2px')
      expect(parseColor(ring.color)).toEqual(parseColor(ring.focus))
      expect(
        contrastRatio(parseColor(ring.color), parseColor(ring.surface)),
      ).toBeGreaterThanOrEqual(3)
      expect(isExcludedViolet(parseColor(ring.color))).toBe(false)
    }
  })
})

test('supports 320px reflow and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/design-system')
  await expect(
    page.getByRole('heading', { name: 'Accessible tokens and UI primitives' }),
  ).toBeVisible()

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth)

  const motion = await page.evaluate(() => {
    const button = document.querySelector('.ui-btn')
    const skeleton = document.querySelector('.ui-skeleton__block')
    return {
      transitionDuration: button ? getComputedStyle(button).transitionDuration : '',
      skeletonAnimation: skeleton ? getComputedStyle(skeleton).animationName : '',
    }
  })
  expect(motion.transitionDuration).toBeTruthy()
  const seconds = motion.transitionDuration
    .split(',')
    .map((part) => part.trim())
    .map((part) => (part.endsWith('ms') ? Number.parseFloat(part) / 1000 : Number.parseFloat(part)))
  expect(Math.max(...seconds)).toBeLessThanOrEqual(0.001)
  expect(motion.skeletonAnimation).toBe('none')
})

test('coarse pointer controls meet 44px touch targets', async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await page.goto('/design-system')
  expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)

  const sizes = await page.evaluate(() => {
    const selectors = [
      '.ui-btn',
      '.ui-icon-btn',
      '.ui-chip-btn',
      '.ui-send-btn',
      '.ui-segmented__btn',
      '.ui-field__control',
      '.ui-composer__skip',
    ]
    const results: Array<{ selector: string; label: string; width: number; height: number }> = []
    for (const selector of selectors) {
      for (const element of document.querySelectorAll(selector)) {
        if (!(element instanceof HTMLElement) || element.getClientRects().length === 0) continue
        const rect = element.getBoundingClientRect()
        results.push({
          selector,
          label:
            element.getAttribute('aria-label') || element.textContent?.trim().slice(0, 30) || '',
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        })
      }
    }
    return results
  })
  expect(sizes.length).toBeGreaterThan(15)
  for (const size of sizes) {
    expect(size.height, `${size.selector} (${size.label}) height`).toBeGreaterThanOrEqual(44)
    expect(size.width, `${size.selector} (${size.label}) width`).toBeGreaterThanOrEqual(44)
  }

  await page.getByRole('button', { name: 'More actions' }).click()
  const menuItems = await page
    .getByRole('menu')
    .getByRole('menuitem')
    .evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().height)),
    )
  expect(menuItems.length).toBe(4)
  for (const height of menuItems) expect(height).toBeGreaterThanOrEqual(44)
  await page.keyboard.press('Escape')

  await page.getByTestId('open-sheet').click()
  const closeSize = await page
    .getByRole('dialog', { name: 'More' })
    .getByRole('button', { name: 'Close' })
    .evaluate((element) => {
      const rect = element.getBoundingClientRect()
      return { width: Math.round(rect.width), height: Math.round(rect.height) }
    })
  expect(closeSize.width).toBeGreaterThanOrEqual(44)
  expect(closeSize.height).toBeGreaterThanOrEqual(44)
  await context.close()
})
