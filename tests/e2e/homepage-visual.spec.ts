import { expect, test } from '@playwright/test'

const themes = [
  { name: 'dark', nextAction: 'Switch to light theme' },
  { name: 'light', nextAction: 'Switch to dark theme' },
] as const

test('captures the homepage review images', async ({
  browser,
  isMobile,
}, testInfo) => {
  test.skip(isMobile, 'Review images use exact CSS viewport sizes and DPR 1.')

  const viewports = [
    { name: 'desktop', width: 1348, height: 925, isMobile: false },
    { name: 'mobile', width: 390, height: 844, isMobile: true },
  ]

  for (const { name, width, height, isMobile } of viewports) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      isMobile,
      hasTouch: isMobile,
      reducedMotion: 'reduce',
    })
    try {
      await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'))
      await page.goto(new URL('/', testInfo.project.use.baseURL).href)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].map((image) => {
            image.loading = 'eager'
            return image.decode()
          }),
        )
      })

      await expect(
        page.locator('#primary-navigation [aria-current="location"]'),
      ).toHaveCount(1)
      for (const { name: theme, nextAction } of themes) {
        await expect(page.locator('html')).toHaveClass(theme)
        const themeToggle = page.getByRole('button', { name: nextAction })
        await expect(
          themeToggle.locator('svg.iconify[viewBox] path').first(),
        ).toBeAttached()
        await page.screenshot({
          path: testInfo.outputPath(`${name}-${theme}.png`),
          animations: 'disabled',
          scale: 'css',
          fullPage: true,
        })
        await page.locator('#about').screenshot({
          path: testInfo.outputPath(`about-${name}-${theme}.png`),
          animations: 'disabled',
          scale: 'css',
        })
        await page.evaluate(() => window.scrollTo(0, 0))
        if (name === 'desktop' && theme === 'dark') {
          await page.screenshot({
            path: testInfo.outputPath('desktop-dark-first-viewport.png'),
            animations: 'disabled',
            scale: 'css',
          })
        }
        if (theme === 'dark') {
          await themeToggle.click()
        }
      }
    } finally {
      await page.close()
    }
  }
})
