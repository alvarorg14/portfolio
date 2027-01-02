import { expect, test, type Page } from '@playwright/test'

const expand = (page: Page) =>
  page.getByRole('button', { name: 'All projects', exact: true })
const project = (page: Page) =>
  page.getByRole('link', { name: 'Local PVC Exporter', exact: true })
const resume = (page: Page) =>
  page.getByRole('link', { name: 'Résumé', exact: true })
const palette = (page: Page) =>
  page.getByRole('button', { name: 'Quick access' })
const terminal = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Open terminal' })
const dialog = (page: Page) => page.getByRole('dialog')

export async function fillPalette(page: Page, query: string) {
  const input = dialog(page).getByRole('combobox', { name: 'Search portfolio' })
  await expect(input).toBeFocused()
  await input.fill(query)
}

export async function describeProject(page: Page) {
  const input = dialog(page).getByRole('textbox', { name: 'Terminal command' })
  await expect(input).toBeFocused()
  await input.fill('kubectl describe project local-pvc-exporter')
  await input.press('Enter')
  await expect(
    dialog(page).getByRole('link', { name: 'Local PVC Exporter' }),
  ).toBeVisible()
}

test('captures the interaction review states at both approved viewport sizes', async ({
  browser,
  isMobile,
}, testInfo) => {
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
      await page.goto(new URL('/', testInfo.project.use.baseURL).href)
      await expect(palette(page)).toBeVisible()
      for (const theme of ['dark', 'light']) {
        await expect(page.locator('html')).toHaveClass(theme)
        async function capture(name: string, fullPage = false) {
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({
            path: testInfo.outputPath(`${viewport.name}-${theme}-${name}.png`),
            animations: 'disabled',
            fullPage,
            scale: 'css',
          })
        }
        async function dismiss() {
          await dialog(page)
            .getByRole('button', { name: 'Close', exact: true })
            .click()
          await expect(dialog(page)).toHaveCount(0)
        }

        if (!viewport.mobile) {
          const developer = page.getByRole('button', {
            name: 'L3 Developer Platform',
          })
          await developer.focus()
          await expect(page.getByRole('tooltip')).toContainText('Backstage')
          await capture('platform-stack-focus')
          await page.keyboard.press('Escape')
        }

        for (const [marker, title] of [
          ['l3', 'L3 Developer Platform'],
          ['l2', 'L2 AI Infrastructure'],
          ['l1', 'L1 Infrastructure & Observability'],
          ['l0', 'L0 Cloud & Bare Metal'],
        ]) {
          await page.getByRole('button', { name: title, exact: true }).click()
          await expect(dialog(page)).toHaveAccessibleName(title!)
          await expect(
            dialog(page).getByRole('list', { name: 'Technologies' }),
          ).toBeVisible()
          await capture(`platform-stack-${marker}`)
          await dismiss()
        }

        await expand(page).click()
        await expect(page.locator('#featured-grid h3')).toHaveCount(6)
        await page.locator('#featured-grid img').evaluateAll(async (images) => {
          await Promise.all(
            images.map((element) => {
              const image = element as HTMLImageElement
              image.loading = 'eager'
              return image.decode()
            }),
          )
        })
        await capture('expanded-projects', true)

        await project(page).click()
        await expect(
          dialog(page).getByRole('link', { name: 'Read case study' }),
        ).toBeVisible()
        await dialog(page)
          .locator('img')
          .evaluate((image) => (image as HTMLImageElement).decode())
        await capture('project-preview')
        await dismiss()
        await page.getByRole('button', { name: 'Featured only' }).click()

        await resume(page).click()
        await expect(
          dialog(page).getByRole('link', { name: 'Download PDF' }),
        ).toBeVisible()
        await capture('resume-preview')
        await dismiss()

        await palette(page).click()
        await fillPalette(page, 'kubernetes')
        await expect(dialog(page).getByRole('option')).toHaveText([
          'Local PVC Exporter',
          'Multicloud GitOps Platform',
          'KubeWattch',
          'Certified Kubernetes Application Developer (CKAD)',
        ])
        await capture('quick-access')
        await dismiss()

        await terminal(page).click()
        await describeProject(page)
        await capture('terminal')
        await dismiss()

        if (viewport.mobile) {
          await page.locator('summary').click()
          await expect(
            page.getByRole('navigation', { name: 'Primary' }),
          ).toBeVisible()
          await capture('menu')
          await page.keyboard.press('Escape')
          await palette(page).click()
          await fillPalette(page, 'no results expected')
          await expect(dialog(page).getByRole('status')).toHaveText(
            'No matching results',
          )
          await capture('quick-access-empty')
          await dismiss()
        }
        if (theme === 'dark')
          await page
            .getByRole('button', { name: 'Switch to light theme' })
            .click()
      }
    } finally {
      await page.close()
    }
  }
})

test('fits the open palette across layout boundaries, zoom and forced colors', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Explicit viewport and zoom sweep uses desktop Chromium.')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  for (const theme of ['dark', 'light']) {
    await expect(page.locator('html')).toHaveClass(theme)
    await palette(page).click()
    await fillPalette(page, 'kubernetes')
    for (const width of [320, 390, 768, 780, 781, 900, 901, 1024, 1348, 1440]) {
      await page.setViewportSize({ width, height: 925 })
      const bounds = (await dialog(page).boundingBox())!
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      await expect(
        dialog(page).getByRole('button', { name: 'Close', exact: true }),
      ).toBeInViewport()
      await expect(dialog(page).getByRole('combobox')).toBeInViewport()
    }
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(
      dialog(page).getByRole('option', { selected: true }),
    ).toHaveCSS('border-top-style', 'solid')
    await page.evaluate(() => {
      document.documentElement.style.zoom = '2'
    })
    await expect(dialog(page).getByRole('combobox')).toBeInViewport()
    await expect(
      dialog(page).getByRole('button', { name: 'Close', exact: true }),
    ).toBeInViewport()
    await page.evaluate(() => {
      document.documentElement.style.removeProperty('zoom')
    })
    await page.emulateMedia({ forcedColors: 'none' })
    await page.keyboard.press('Escape')
    if (theme === 'dark')
      await page.getByRole('button', { name: 'Switch to light theme' }).click()
  }
})

test('keeps the active terminal input and Close visible when the mobile viewport shrinks', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Uses the touch-enabled phone preset.')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await terminal(page).click()
  await describeProject(page)
  const input = dialog(page).getByRole('textbox', { name: 'Terminal command' })
  await page.setViewportSize({ width: 390, height: 360 })
  await expect(input).toBeFocused()
  await expect(input).toBeInViewport({ ratio: 1 })
  await expect(
    dialog(page).getByRole('button', { name: 'Close', exact: true }),
  ).toBeInViewport({ ratio: 1 })
})
