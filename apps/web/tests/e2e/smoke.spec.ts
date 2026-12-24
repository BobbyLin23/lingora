import { expect, test } from '@playwright/test'

test('serves the home page and health check', async ({ page, request }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Lingora' })).toBeVisible()
  await expect(
    page.getByText('Turn what you already read into English you can use without prompting.'),
  ).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  const health = await request.get('/api/health')
  expect(health.ok()).toBe(true)
  expect(await health.json()).toEqual({ status: 'ok' })
  expect(pageErrors).toEqual([])
})
