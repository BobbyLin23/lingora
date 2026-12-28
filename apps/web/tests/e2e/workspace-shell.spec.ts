import { expect, test } from '@playwright/test'

test.describe('workspace shell', () => {
  test('resolves system light theme on the workspace route', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/workspace')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f9fdf6')
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()
  })

  test('desktop shows four destinations, split reader, and stacked controls work', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ colorScheme: 'dark' })
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.goto('/')
    await page.getByRole('link', { name: 'Open workspace shell' }).click()
    await expect(page).toHaveURL(/\/workspace$/)
    const articleHeading = page.getByRole('heading', {
      level: 1,
      name: 'When manual checks break down',
    })
    await expect(articleHeading).toBeVisible()
    await expect(articleHeading).toBeFocused()
    await expect(page.getByRole('status')).toHaveText('When manual checks break down')

    const rail = page.locator('.shell-rail')
    const sidebar = page.locator('#sidebar')
    const tutor = page.getByRole('complementary', { name: 'Tutor' })
    await expect(rail).toBeVisible()
    await expect(sidebar).toBeVisible()
    await expect(tutor).toBeVisible()
    await expect(page.locator('.shell-bottom')).toBeHidden()
    await expect(page.locator('.shell-topbar__toggle')).toBeHidden()

    for (const name of ['Home', 'Library', 'Review, 1 due', 'Insights']) {
      await expect(rail.getByRole('button', { name })).toBeVisible()
    }
    await expect(rail.getByRole('button', { name: 'Library' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(rail.getByRole('navigation').getByRole('button')).toHaveCount(4)

    const railBox = await rail.boundingBox()
    const sidebarBox = await sidebar.boundingBox()
    const topbarBox = await page.locator('.shell-topbar').boundingBox()
    const articleBox = await page.locator('.reader-article').boundingBox()
    const tutorBox = await tutor.boundingBox()
    expect(Math.round(railBox?.width ?? 0)).toBe(48)
    expect(Math.round(sidebarBox?.width ?? 0)).toBe(256)
    expect(Math.round(topbarBox?.height ?? 0)).toBe(48)
    expect(Math.round(tutorBox?.width ?? 0)).toBe(370)
    expect(tutorBox?.x ?? 0).toBeGreaterThanOrEqual(
      (articleBox?.x ?? 0) + (articleBox?.width ?? 0) - 1,
    )

    const overflow = await page.evaluate(() => {
      const shell = document.querySelector<HTMLElement>('.workspace-shell')
      return {
        document: document.documentElement.scrollWidth - window.innerWidth,
        shell: shell ? shell.scrollWidth - shell.clientWidth : 0,
      }
    })
    expect(overflow.document).toBeLessThanOrEqual(0)
    expect(overflow.shell).toBeLessThanOrEqual(0)

    await page.getByRole('button', { name: 'at scale', exact: true }).click()
    await expect(page.getByRole('status')).toHaveText('Tutor opened for at scale.')
    await expect(tutor.getByText('In plain English')).toBeVisible()
    await page.getByRole('button', { name: 'Save phrase for review' }).click()
    await expect(tutor.getByText('Saved with the sentence')).toBeVisible()
    await expect(page.getByText('Phrase saved')).toBeVisible()
    await expect(tutor.getByRole('button', { name: 'Back to Home' })).toBeFocused()

    await page.getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible()

    await rail.getByRole('button', { name: 'Review, 1 due' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Review' })).toBeVisible()
    await expect(sidebar.getByText('Source hidden during review')).toBeVisible()
    await expect(sidebar.getByText(/stay hidden until this review is done/)).toBeVisible()

    await rail.getByRole('button', { name: 'Library' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'When manual checks break down' }),
    ).toBeVisible()
    expect(pageErrors).toEqual([])
  })

  test('desktop focus order follows rail, sidebar, topbar, and main content', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/workspace')

    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main')).toBeFocused()
    expect(
      await page.locator('#main').evaluate((element) => getComputedStyle(element).outlineStyle),
    ).not.toBe('none')

    await page.goto('/workspace')
    const expectedStops: Array<{
      role: 'link' | 'button'
      name: string | RegExp
      exact?: boolean
    }> = [
      { role: 'link', name: 'Skip to main content' },
      { role: 'link', name: 'Lingora start page' },
      { role: 'button', name: 'Home' },
      { role: 'button', name: 'Library' },
      { role: 'button', name: 'Review, 1 due' },
      { role: 'button', name: 'Insights' },
      { role: 'button', name: 'Account menu' },
      { role: 'button', name: /Written review/ },
      { role: 'button', name: /When manual checks break down/ },
      { role: 'button', name: /at scale Saved phrase/ },
      { role: 'button', name: 'More workspace actions' },
      { role: 'button', name: 'Switch to light theme' },
      { role: 'button', name: 'More actions' },
      { role: 'button', name: 'at scale', exact: true },
    ]

    for (const stop of expectedStops) {
      await page.keyboard.press('Tab')
      const focused = page.getByRole(stop.role, { name: stop.name, exact: stop.exact })
      await expect(focused).toBeFocused()
    }
  })

  test('320px uses bottom navigation and drawer traps focus, closes with Escape and backdrop', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.emulateMedia({ colorScheme: 'dark' })
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto('/workspace')

    await expect(
      page.getByRole('heading', { level: 1, name: 'When manual checks break down' }),
    ).toBeVisible()
    await expect(page.locator('.shell-rail')).toBeHidden()
    await expect(page.locator('.shell-bottom')).toBeVisible()
    await expect(page.locator('.shell-topbar__chip')).toBeHidden()
    await expect(page.locator('#sidebar')).toBeHidden()
    await expect(page.locator('.shell-topbar__toggle')).toBeVisible()

    const bottom = page.locator('.shell-bottom')
    for (const name of ['Home', 'Library', 'Review, 1 due', 'Insights', 'More']) {
      await expect(bottom.getByRole('button', { name })).toBeVisible()
    }
    await expect(bottom.getByRole('button', { name: 'Library' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    const articleBox = await page.locator('.reader-article').boundingBox()
    const tutorBox = await page.locator('#tutor').boundingBox()
    expect(articleBox?.width ?? 0).toBeLessThanOrEqual(320)
    expect(tutorBox?.y ?? 0).toBeGreaterThanOrEqual(
      (articleBox?.y ?? 0) + (articleBox?.height ?? 0) - 1,
    )
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

    const toggle = page.locator('.shell-topbar__toggle')
    await toggle.click()
    const drawer = page.locator('#sidebar')
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveAttribute('role', 'dialog')
    await expect(drawer).toHaveAttribute('aria-modal', 'true')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toHaveJSProperty(
      'inert',
      true,
    )
    const close = drawer.getByRole('button', { name: 'Close sidebar' })
    await expect(close).toBeFocused()
    expect(
      await page.locator('.shell-main').evaluate((element) => element.hasAttribute('inert')),
    ).toBe(true)

    await expect.poll(async () => Math.round((await drawer.boundingBox())?.x ?? -1)).toBe(0)
    const drawerBox = await drawer.boundingBox()
    expect(Math.round(drawerBox?.width ?? 0)).toBe(Math.round(Math.min(320 * 0.86, 302)))

    await page.keyboard.press('Shift+Tab')
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#sidebar')))).toBe(
      true,
    )
    for (let index = 0; index < 12; index += 1) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#sidebar')))).toBe(
        true,
      )
    }

    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toBeFocused()
    await expect(drawer).not.toHaveAttribute('role', 'dialog')
    await expect(drawer).toHaveJSProperty('inert', true)
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toHaveJSProperty(
      'inert',
      false,
    )

    await toggle.click()
    await expect(drawer).toBeVisible()
    await page.locator('.shell-backdrop').click({ position: { x: 310, y: 300 } })
    await expect(drawer).toBeHidden()
    await expect(toggle).toBeFocused()
    await expect(drawer).toHaveJSProperty('inert', true)
    expect(pageErrors).toEqual([])
  })

  test('coarse pointer shell controls meet 44px touch targets', async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
    })
    const page = await context.newPage()
    await page.goto('/workspace')
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)

    await page.locator('.shell-topbar__toggle').click()
    await expect(page.locator('#sidebar')).toBeVisible()

    const selectors = [
      '.shell-topbar__toggle',
      '.shell-topbar__actions .ui-icon-btn',
      '.shell-bottom__tab',
      '.shell-sidebar__close',
      '.shell-sidebar__row',
      '.shell-sidebar__footer .ui-icon-btn',
    ]
    const sizes = await page.evaluate((selectedSelectors) => {
      const results: Array<{ selector: string; label: string; width: number; height: number }> = []
      for (const selector of selectedSelectors) {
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
    }, selectors)
    expect(sizes.length).toBeGreaterThan(6)
    for (const size of sizes) {
      expect(size.height, `${size.selector} (${size.label}) height`).toBeGreaterThanOrEqual(44)
      expect(size.width, `${size.selector} (${size.label}) width`).toBeGreaterThanOrEqual(44)
    }
    await context.close()
  })

  test('tablet drawer and compact desktop breakpoint follow the approved layout', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 900 })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/workspace')

    await expect(page.locator('.shell-rail')).toBeVisible()
    await expect(page.locator('.shell-bottom')).toBeHidden()
    await expect(page.locator('#sidebar')).toBeHidden()
    await expect(page.locator('.shell-topbar__chip')).toBeVisible()
    const toggle = page.locator('.shell-topbar__toggle')
    await expect(toggle).toBeVisible()

    await toggle.click()
    const drawer = page.locator('#sidebar')
    await expect(drawer).toBeVisible()
    await expect.poll(async () => Math.round((await drawer.boundingBox())?.x ?? -1)).toBe(48)
    const drawerBox = await drawer.boundingBox()
    expect(Math.round(drawerBox?.width ?? 0)).toBe(256)
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(toggle).toBeFocused()

    await toggle.click()
    await expect(drawer).toBeVisible()
    const close = drawer.getByRole('button', { name: 'Close sidebar' })
    await expect(close).toBeFocused()
    await page.setViewportSize({ width: 1024, height: 900 })
    await expect(page.locator('#sidebar')).toBeVisible()
    await expect(page.locator('.shell-topbar__toggle')).toBeHidden()
    await expect(drawer.getByRole('button', { name: /Written review/ })).toBeFocused()
    await expect(drawer).toHaveJSProperty('inert', false)
    const sidebarBox = await page.locator('#sidebar').boundingBox()
    expect(Math.round(sidebarBox?.width ?? 0)).toBe(256)
    const articleBox = await page.locator('.reader-article').boundingBox()
    const tutorBox = await page.locator('#tutor').boundingBox()
    expect(tutorBox?.y ?? 0).toBeGreaterThanOrEqual(
      (articleBox?.y ?? 0) + (articleBox?.height ?? 0) - 1,
    )

    await page.setViewportSize({ width: 1200, height: 900 })
    const splitArticleBox = await page.locator('.reader-article').boundingBox()
    const splitTutorBox = await page.locator('#tutor').boundingBox()
    expect(Math.round(splitTutorBox?.width ?? 0)).toBe(370)
    expect(splitTutorBox?.x ?? 0).toBeGreaterThanOrEqual(
      (splitArticleBox?.x ?? 0) + (splitArticleBox?.width ?? 0) - 1,
    )
  })
})
