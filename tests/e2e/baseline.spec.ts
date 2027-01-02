import { expect, test } from '@playwright/test'

const views = [
  ['home', '/'],
  ['catalog', '/projects/'],
  ['case', '/projects/local-pvc-exporter/'],
  ['resume', '/resume/'],
  ['404', '/missing/visual/path/'],
] as const

for (const theme of ['dark', 'light']) {
  for (const [profile, width, height] of [
    ['desktop', 1348, 925],
    ['phone', 390, 844],
  ] as const) {
    test(`matches ${profile} ${theme} pages and dialogs`, async ({ page }) => {
      test.setTimeout(120_000)
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript(
        (theme) => localStorage.setItem('portfolio.theme', theme),
        theme,
      )
      const capture = async (name: string, fullPage = true) => {
        await expect(page.locator('html')).toHaveClass(
          new RegExp(`\\b${theme}\\b`),
        )
        await page.evaluate(async () => {
          await document.fonts.ready
          for (const value of document.querySelectorAll<HTMLElement>(
            '[data-snapshot-value]',
          )) {
            value.style.visibility = 'hidden'
          }
          await Promise.all(
            [...document.images].map((image) => {
              image.loading = 'eager'
              return image.decode()
            }),
          )
        })
        await expect
          .soft(page)
          .toHaveScreenshot(`${profile}-${theme}-${name}.png`, {
            fullPage,
            animations: 'disabled',
            caret: 'hide',
            maxDiffPixels: 0,
          })
      }
      for (const [name, path] of views) {
        await page.goto(path)
        await capture(name)
      }
      const dialog = page.getByRole('dialog')
      for (const [name, trigger] of [
        ['layer', page.getByRole('button', { name: 'L2 AI Infrastructure' })],
        [
          'project',
          page.getByRole('link', { name: 'Local PVC Exporter', exact: true }),
        ],
        ['palette', page.getByRole('button', { name: 'Quick access' })],
        [
          'terminal',
          page
            .getByRole('banner')
            .getByRole('button', { name: 'Open terminal' }),
        ],
      ] as const) {
        await page.goto('/')
        await trigger.click()
        const textbox = dialog.getByRole('textbox')
        if (name === 'layer') {
          await expect(
            dialog.getByRole('link', { name: 'View my experience' }),
          ).toBeVisible()
        } else if (name === 'terminal') {
          await textbox.fill('kubectl get projects')
          await textbox.press('Enter')
          await expect(
            dialog.getByRole('link', { name: 'KubeWattch' }),
          ).toBeVisible()
        } else {
          await expect(dialog.getByRole('heading', { level: 2 })).toBeVisible()
        }
        await capture(name, false)
      }
    })
  }
}
