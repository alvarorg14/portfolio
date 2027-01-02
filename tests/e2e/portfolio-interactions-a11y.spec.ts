import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { scanAxe } from './axe-scan.ts'

test('scans all open dialog states in both themes against WCAG AA rules', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  const states = [
    ...[
      'L3 Developer Platform',
      'L2 AI Infrastructure',
      'L1 Infrastructure & Observability',
      'L0 Cloud & Bare Metal',
    ].map((name) => ({
      trigger: page.getByRole('button', { name }),
      ready: dialog.getByRole('list', { name: 'Technologies' }),
    })),
    {
      trigger: page.getByRole('link', {
        name: 'Local PVC Exporter',
        exact: true,
      }),
      ready: dialog.getByRole('link', { name: 'Read case study' }),
    },
    {
      trigger: page.getByRole('link', { name: 'Résumé', exact: true }),
      ready: dialog.getByRole('link', { name: 'Download PDF' }),
    },
    {
      trigger: page.getByRole('button', { name: 'Quick access' }),
      ready: dialog.getByRole('combobox'),
    },
    {
      trigger: page
        .getByRole('banner')
        .getByRole('button', { name: 'Open terminal' }),
      ready: dialog.getByRole('textbox'),
    },
  ]
  const report = []
  for (const theme of ['dark', 'light']) {
    for (const { trigger, ready } of states) {
      await trigger.click()
      await expect(ready).toBeVisible()
      if ((await ready.getAttribute('id')) === 'terminal-command') {
        await ready.fill('kubectl get projects')
        await ready.press('Enter')
        await expect(
          dialog.getByRole('link', { name: 'KubeWattch' }),
        ).toBeVisible()
      }
      const result = await scanAxe(page, '#portfolio-dialog')
      const state = {
        theme,
        viewport: page.viewportSize(),
        dialog: await dialog.locator('h2').textContent(),
        violations: result.violations,
        incomplete: result.incomplete,
      }
      report.push(state)
      expect.soft(result.violations, `${state.dialog} (${theme})`).toEqual([])
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    }
    if (theme === 'dark')
      await page.getByRole('button', { name: 'Switch to light theme' }).click()
  }
  await writeFile(
    testInfo.outputPath('axe-dialogs.json'),
    JSON.stringify(report, null, 2),
  )
})
