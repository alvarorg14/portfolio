import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import axe from 'axe-core'

declare global {
  interface Window {
    axe: Pick<typeof axe, 'run'>
  }
}

test('scans all open dialog states in both themes against WCAG AA rules', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.addScriptTag({ content: axe.source })
  const dialog = page.getByRole('dialog')
  const states = [
    {
      trigger: page.getByRole('button', { name: 'AI inference' }),
      ready: dialog.getByRole('link', { name: 'View LiteLLM contribution' }),
    },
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
      const result = await page.evaluate(() =>
        window.axe.run('#portfolio-dialog', {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          },
        }),
      )
      const state = {
        theme,
        dialog: await dialog.locator('h2').textContent(),
        violations: result.violations,
        incomplete: result.incomplete.map(({ id }) => id),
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
