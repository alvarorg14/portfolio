import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

declare global {
  interface Window {
    recordPolicyViolation: (value: object) => void
  }
}

test('records policy violations across navigation, lazy interfaces and print', async ({
  page,
}, testInfo) => {
  const observations: unknown[] = []
  const errors: string[] = []
  await page.exposeBinding('recordPolicyViolation', (_, value) =>
    observations.push(value),
  )
  await page.addInitScript(() => {
    localStorage.setItem('portfolio.theme', 'light')
    document.addEventListener('securitypolicyviolation', (event) => {
      window.recordPolicyViolation({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
        disposition: event.disposition,
        page: location.pathname,
      })
    })
  })
  page.on('console', (message) => {
    if (/content security policy|hydration/i.test(message.text()))
      errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  const initial = await page.goto('/')
  const reportOnly = process.env.PORTFOLIO_CSP_REPORT_ONLY === '1'
  expect(
    initial?.headers()[
      reportOnly
        ? 'content-security-policy-report-only'
        : 'content-security-policy'
    ],
  ).toContain("script-src 'self'")
  await expect(page.locator('html')).toHaveClass('light')

  const menu = page.getByLabel('Menu', { exact: true })
  if (await menu.isVisible()) {
    await menu.click()
    await page.keyboard.press('Escape')
  }
  const dialog = page.getByRole('dialog')
  for (const [trigger, ready] of [
    [
      page.getByRole('button', { name: 'L2 AI Infrastructure' }),
      dialog.getByRole('link', { name: 'Explore my work at Unicaja' }),
    ],
    [
      page.getByRole('link', { name: 'Local PVC Exporter', exact: true }),
      dialog.getByRole('link', { name: 'Read case study' }),
    ],
    [
      page.getByRole('link', { name: 'Résumé', exact: true }),
      dialog.getByRole('link', { name: 'Download PDF' }),
    ],
    [
      page.getByRole('button', { name: 'Quick access' }),
      dialog.getByRole('combobox'),
    ],
    [
      page.getByRole('banner').getByRole('button', { name: 'Open terminal' }),
      dialog.getByRole('textbox'),
    ],
  ] as const) {
    await trigger.click()
    await expect(ready).toBeVisible()
    if ((await ready.getAttribute('id')) === 'terminal-command') {
      await ready.fill('projects')
      await ready.press('Enter')
      await expect(
        dialog.getByRole('link', { name: 'KubeWattch' }),
      ).toBeVisible()
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  }

  await page.goto('/projects/?q=go&tech=prometheus')
  await expect(page.getByRole('searchbox')).toHaveValue('go')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/projects/',
  )
  await page
    .getByRole('link', { name: 'Local PVC Exporter', exact: true })
    .click()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/projects/local-pvc-exporter/',
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1)
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    1,
  )
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Local PVC Exporter', exact: true }),
  ).toBeVisible()
  await page.goto('/certifications/#kubestronaut')
  await page.getByLabel(/^CKAD · /).click()
  await page.getByRole('link', { name: 'CKAD details', exact: true }).click()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/certifications/ckad/',
  )
  await page
    .locator('img[src="/images/certifications/ckad.svg"]')
    .evaluate((image: HTMLImageElement) => image.decode())
  await page.goto('/experience/')
  await page
    .getByRole('link', {
      name: 'Software Engineer, Platform & AI Infrastructure',
    })
    .click()
  await expect(page.locator('main h1')).toBeFocused()
  await page.goto('/education/')
  await page
    .getByRole('link', { name: 'Master’s in DevOps Engineering' })
    .click()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/education/devops-masters/',
  )
  const primary = page.locator('#primary-navigation')
  if (await menu.isVisible()) await menu.click()
  await primary.getByRole('link', { name: 'About', exact: true }).click()
  await expect(page).toHaveURL('/about/')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/about/',
  )
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    0,
  )
  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page.locator('#about')).toBeFocused()
  await page.goto('/resume/')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.emulateMedia({ media: null })
  await page.goto('/missing/csp/path/')
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Platform Engineer',
  )
  await writeFile(
    testInfo.outputPath('csp.json'),
    JSON.stringify({ reportOnly, observations, errors }, null, 2),
  )
  expect(observations).toEqual([])
  expect(errors).toEqual([])
})
