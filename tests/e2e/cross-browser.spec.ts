import { expect, test } from '@playwright/test'

test('uses local progressive enhancements in a complete browser journey', async ({
  page,
  context,
  baseURL,
}) => {
  const unexpected: string[] = []
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === baseURL) return route.continue()
    unexpected.push(url.origin)
    return route.abort()
  })
  page.on('pageerror', (error) => unexpected.push(error.message))
  page.on('console', (message) => {
    if (/hydration|violates.*content security policy/i.test(message.text()))
      unexpected.push(message.text())
  })
  await page.goto('/certifications/#kubestronaut')
  await page.getByLabel(/^CKAD · /).click()
  await page.getByRole('link', { name: 'CKAD details', exact: true }).click()
  await expect(page).toHaveURL('/certifications/ckad/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Certified Kubernetes Application Developer (CKAD)',
  )
  await page.goto('/projects/openlicensd/')
  await expect(
    page.getByRole('heading', { name: 'OpenLicensd', exact: true }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Back to projects' }).click()
  const search = page.getByRole('searchbox')
  await expect(search).toBeEnabled()
  await search.click()
  await search.pressSequentially('pvc')
  const pvc = page.getByRole('link', {
    name: 'Local PVC Exporter',
    exact: true,
  })
  await expect(pvc).toBeVisible()
  await expect(page).toHaveURL(/[?&]q=pvc/)
  await pvc.click()
  await expect(page).toHaveURL('/projects/local-pvc-exporter/')
  await expect(
    page.getByRole('heading', {
      name: 'Local PVC Exporter',
      exact: true,
      level: 1,
    }),
  ).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/projects/?q=pvc')
  await expect(search).toHaveValue('pvc')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com/projects/',
  )
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveClass('light')
  const palette = page.getByRole('button', { name: 'Quick access' })
  await palette.focus()
  await palette.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('combobox')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(palette).toBeFocused()
  const menu = page.getByLabel('Menu', { exact: true })
  if (await menu.isVisible()) {
    await menu.click()
    await expect(
      page.getByRole('navigation', { name: 'Primary' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
  }
  await page.goto('/')
  await page.getByRole('button', { name: 'L2 AI Infrastructure' }).click()
  await expect(
    dialog.getByRole('link', { name: 'Explore my work at Unicaja' }),
  ).toBeVisible()
  await dialog.getByRole('link', { name: 'Explore my work at Unicaja' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Platform Engineer & AI Infrastructure',
  )
  await page.getByRole('link', { name: 'All experience' }).click()
  await expect(page).toHaveURL('/experience/')
  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page).toHaveURL('/#experience')
  await page.goto('/education/')
  // Quick access appears when the shared navigation handlers are ready.
  await expect(palette).toBeVisible()
  await page
    .getByRole('link', { name: 'Master’s in DevOps Engineering' })
    .click()
  await expect(page.locator('main h1')).toBeFocused()
  await page
    .getByRole('link', { name: 'Explore the Multicloud GitOps Platform' })
    .click()
  await expect(page).toHaveURL('/projects/multicloud-gitops/')
  await page.goto('/#about')
  await expect(palette).toBeVisible()
  await page.getByRole('link', { name: 'Read my full story' }).click()
  await expect(page).toHaveURL('/about/')
  await expect(
    page.getByRole('heading', { name: 'About me', level: 1 }),
  ).toBeFocused()
  await page.getByRole('link', { name: 'KubeWattch', exact: true }).click()
  await expect(page).toHaveURL('/projects/kubewattch/')
  await page.goBack()
  await expect(page).toHaveTitle('About me — Álvaro Rodríguez González')
  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page).toHaveURL('/#about')
  await expect(page.locator('#about')).toBeFocused()
  await page.goto('/')
  await expect(palette).toBeVisible()
  await page
    .getByRole('link', { name: 'Local PVC Exporter', exact: true })
    .click()
  await expect(
    dialog.getByRole('link', { name: 'Read case study' }),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Open terminal' })
    .click()
  const terminal = dialog.getByRole('textbox')
  await terminal.fill('kubectl get projects')
  await terminal.press('Enter')
  await expect(dialog.getByRole('link', { name: 'KubeWattch' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('body')).not.toHaveAttribute(
    'style',
    /position:\s*fixed/,
  )
  await page.getByRole('link', { name: 'Résumé', exact: true }).click()
  await dialog.getByRole('link', { name: /open full résumé/i }).click()
  await expect(page).toHaveURL('/resume/')
  await expect(
    page.getByRole('link', { name: 'Download PDF' }),
  ).toHaveAttribute('href', '/resume.pdf')
  expect((await page.goto('/missing/nested/path/'))?.status()).toBe(404)
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'View projects' }).click()
  await expect(page).toHaveURL('/projects/')
  expect(unexpected).toEqual([])
})

test('recovers from a real missing path without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  try {
    expect((await page.goto('/projects/missing-slug/'))?.status()).toBe(404)
    await expect(page).toHaveTitle('Page not found')
    expect((await page.reload())?.status()).toBe(404)
    await page.getByRole('link', { name: 'Home', exact: true }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Platform Engineer',
    )
  } finally {
    await page.close()
  }
})
