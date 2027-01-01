import { expect, test } from '@playwright/test'

test.describe('prerendered page', () => {
  test.use({ javaScriptEnabled: false })

  test('renders and links to sections without JavaScript', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    expect(await response?.text()).toContain('Typography, colors, and controls')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Portfolio design system',
    )
    await expect(
      page.getByRole('heading', { name: 'Light palette' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'View typography' }).click()
    await expect(page).toHaveURL(/#type$/)
    await expect(
      page.getByRole('heading', { name: 'Typography' }),
    ).toBeInViewport()
  })
})

test('loads locally hosted assets and hydrates without errors', async ({
  page,
  request,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Hydration')) {
      errors.push(message.text())
    }
  })

  await page.goto('/', { waitUntil: 'load' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(9, 12, 18)',
  )
  await expect(
    page.getByRole('article').filter({ hasText: 'Light palette' }),
  ).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  const typography = await page.evaluate(async () => {
    await document.fonts.ready
    return {
      families: [...document.fonts]
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family.replaceAll('"', '')),
      width: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }
  })
  expect(typography.families).toEqual(
    expect.arrayContaining(['Inter', 'DM Mono']),
  )
  expect(typography.width).toBe(typography.viewport)

  const assets = [
    ['/fonts/inter-latin-variable.woff2', 'font/woff2'],
    ['/fonts/dm-mono-latin-400.woff2', 'font/woff2'],
    ['/images/portrait.webp', 'image/webp'],
  ] as const
  for (const [path, contentType] of assets) {
    const response = await request.get(path)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain(contentType)
  }

  expect((await request.get('/missing-asset.js')).status()).toBe(404)
  expect(errors).toEqual([])
})
