import { expect, test, type Page } from '@playwright/test'
import background from '../unit/fixtures/background-routes.json' with { type: 'json' }

const reviewPages = [
  { path: '/about/', name: 'about' },
  { path: '/projects/', name: 'catalog' },
  { path: '/projects/multicloud-gitops/', name: 'case-study' },
  { path: '/resume/', name: 'resume' },
  ...background.pages.map(({ path, id }) => ({
    path,
    name: id ?? path.slice(1, -1),
  })),
]

async function finishLayout(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map((image) => {
        image.loading = 'eager'
        return image.decode()
      }),
    )
  })
}

test('captures the About page, catalogs, details, résumé and empty state', async ({
  browser,
  isMobile,
}, testInfo) => {
  test.setTimeout(90_000)
  test.skip(isMobile, 'Review images use exact CSS viewport sizes and DPR 1.')
  for (const viewport of [
    { name: 'desktop', width: 1348, height: 925, mobile: false },
    { name: 'mobile', width: 390, height: 844, mobile: true },
  ]) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
      reducedMotion: 'reduce',
    })
    try {
      await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'))
      for (const { path, name } of reviewPages) {
        await page.goto(new URL(path, testInfo.project.use.baseURL).href)
        for (const theme of ['dark', 'light'] as const) {
          const action = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`
          const toggle = page.getByRole('button', { name: action })
          await expect(toggle).toBeVisible()
          await expect(page.locator('html')).toHaveClass(theme)
          await finishLayout(page)
          await page.screenshot({
            path: testInfo.outputPath(`${name}-${viewport.name}-${theme}.png`),
            animations: 'disabled',
            fullPage: true,
            scale: 'css',
          })
          await toggle.click()
        }
      }

      if (viewport.mobile) {
        await page.goto(
          new URL('/projects/?q=no-match&tech=go', testInfo.project.use.baseURL)
            .href,
        )
        await expect(
          page.getByRole('heading', { name: 'No matching projects' }),
        ).toBeVisible()
        await finishLayout(page)
        await page.screenshot({
          path: testInfo.outputPath('catalog-mobile-dark-empty.png'),
          fullPage: true,
          animations: 'disabled',
        })
      }
    } finally {
      await page.close()
    }
  }
})

test('reflows new pages in both themes and at 200 percent zoom', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90_000)
  test.skip(isMobile, 'CSS viewport and zoom sweep uses desktop Chromium.')
  const widths = [320, 390, 768, 779, 780, 781, 1024, 1348, 1440]

  async function noOverflow() {
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBe(0)
  }

  for (const { path } of [{ path: '/' }, ...reviewPages]) {
    await page.goto(path)
    for (const theme of ['dark', 'light'] as const) {
      const toggle = page.getByRole('button', {
        name: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
      })
      await expect(toggle).toBeVisible()
      for (const width of widths) {
        await page.setViewportSize({ width, height: 925 })
        await noOverflow()
      }
      await page.setViewportSize({ width: 780, height: 925 })
      await page.evaluate(() => {
        document.body.style.zoom = '2'
      })
      await noOverflow()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await page.evaluate(() => {
        document.body.style.removeProperty('zoom')
      })
      await toggle.click()
    }
  }
})
