import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { loadContent } from '../../scripts/content.ts'
import { scanAxe } from './axe-scan.ts'

const { routes } = loadContent()

for (const theme of ['dark', 'light']) {
  test(`scans public pages and expanded controls in ${theme}`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000)
    const evidence: object[] = []
    await page.addInitScript(
      (theme) => localStorage.setItem('portfolio.theme', theme),
      theme,
    )
    const scan = async (label: string) => {
      const result = await scanAxe(page)
      evidence.push({
        label,
        theme,
        viewport: page.viewportSize(),
        url: new URL(page.url()).pathname,
        violations: result.violations,
        incomplete: result.incomplete,
      })
      expect
        .soft(
          result.violations.filter(
            ({ impact }) => impact === 'critical' || impact === 'serious',
          ),
          label,
        )
        .toEqual([])
    }
    for (const route of [...routes, '/missing/a11y/path/']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await scan(route)
    }
    await page.goto('/certifications/#kubestronaut')
    await page.getByLabel('CKA · In progress', { exact: true }).click()
    await expect(
      page.getByRole('link', { name: 'Official program for CKA', exact: true }),
    ).toBeVisible()
    await scan('expanded certification milestone')

    await page.goto('/')
    await page.getByText('All projects', { exact: true }).click()
    await expect(page.getByText('Featured only')).toBeVisible()
    await scan('expanded projects')
    const menu = page.getByLabel('Menu', { exact: true })
    if (await menu.isVisible()) {
      await menu.click()
      await scan('open mobile menu')
      await page.keyboard.press('Escape')
    }
    await page.getByRole('button', { name: 'Quick access' }).click()
    await page.getByRole('dialog').getByRole('combobox').fill('no such action')
    await scan('empty palette')
    await page.goto('/projects/?q=go&tech=prometheus')
    await expect(page.getByRole('searchbox')).toHaveValue('go')
    await scan('filtered catalog')
    await page.getByRole('searchbox').fill('no such project')
    await expect(page).toHaveURL(/[?&]q=no/)
    await scan('empty catalog')
    await writeFile(
      testInfo.outputPath('axe-pages.json'),
      JSON.stringify(evidence, null, 2),
    )
  })
}
