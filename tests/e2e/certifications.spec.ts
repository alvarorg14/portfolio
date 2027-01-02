import { expect, test } from '@playwright/test'

const catalog = '/certifications/'
const journey = '/certifications/#kubestronaut'
const detail = '/certifications/ckad/'
const title = 'Certified Kubernetes Application Developer (CKAD)'
const certificatePath = '/documents/certifications/ckad.pdf'
const certificateLabel = 'View certificate for CKAD (PDF)'
const progress = /1\s+of\s+5 required certifications earned/

test('navigates between home, catalog, earned detail and journey without JavaScript', async ({
  browser,
  baseURL,
}, testInfo) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: testInfo.project.use.viewport,
  })
  try {
    await page.goto('/#certifications')
    const home = page.getByRole('region', {
      name: 'Certifications',
      exact: true,
    })
    await expect(home.getByRole('link', { name: title })).toHaveAttribute(
      'href',
      detail,
    )
    await expect(
      home.getByRole('link', { name: certificateLabel }),
    ).toHaveCount(0)
    await expect(
      home.getByRole('link', { name: 'Journey to Kubestronaut' }),
    ).toHaveAttribute('href', journey)
    await expect(
      page
        .getByRole('region', { name: 'Education', exact: true })
        .getByRole('link', { name: 'Explore my GitOps thesis' }),
    ).toHaveAttribute('href', '/projects/multicloud-gitops/')
    await home.getByRole('link', { name: 'View all certifications' }).click()
    await expect(page).toHaveURL(catalog)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Certifications',
    )
    await expect(
      page.getByRole('link', { name: certificateLabel }),
    ).toHaveAttribute('href', certificatePath)
    await page.getByRole('link', { name: 'View details for CKAD' }).click()
    await expect(page).toHaveURL(detail)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'What it covers',
      'How I apply it',
      'How I prepared',
      'Related projects',
    ])
    await expect(
      page.getByRole('link', { name: 'Official program for CKAD' }),
    ).toHaveAttribute(
      'href',
      'https://www.cncf.io/training/certification/ckad/',
    )
    await expect(
      page.getByRole('link', { name: certificateLabel }),
    ).toHaveAttribute('href', certificatePath)
    await expect(
      page.getByRole('link', { name: /verify credential/i }),
    ).toHaveCount(0)
    await expect(page.locator('time[datetime="2026-02-24"]')).toHaveText(
      'February 24, 2026',
    )
    await expect(page.locator('time[datetime="2028-02-24"]')).toHaveText(
      'February 24, 2028',
    )
    const certificate = await page.request.head(certificatePath)
    expect(certificate.status()).toBe(200)
    expect(certificate.headers()['content-type']).toBe('application/pdf')
    await expect(
      page.getByRole('link', { name: 'Local PVC Exporter' }),
    ).toHaveAttribute('href', '/projects/local-pvc-exporter/')
    await expect(
      page.getByRole('link', { name: 'KubeWattch' }),
    ).toHaveAttribute('href', '/projects/kubewattch/')
    await page
      .getByRole('link', { name: 'See my Kubestronaut journey' })
      .click()
    await expect(page).toHaveURL(journey)
    const region = page.getByRole('region', { name: 'Journey to Kubestronaut' })
    await expect(region).toHaveAttribute('tabindex', '-1')
    await expect(region.getByText(/Progress as of/)).toContainText(/\(UTC\)/)
    await region.getByText('Requirement dates', { exact: true }).click()
    await expect(
      region.getByText(
        'Through February 14, 2027 · CKAD, CKA, CKS, KCNA, KCSA',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(
      region.getByText(
        'From February 15, 2027 · CKAD, CKA, CKS, KCNA, KCSA, CKNE',
        { exact: true },
      ),
    ).toBeVisible()
    await page.getByLabel('CKA · In progress', { exact: true }).click()
    await expect(
      region.getByRole('link', {
        name: 'Official program for CKA',
        exact: true,
      }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Back to homepage' }).click()
    await expect(page).toHaveURL('/#certifications')
  } finally {
    await page.close()
  }
})

test('tracks certifications and supports normal, modified and history navigation', async ({
  page,
  context,
  isMobile,
  request,
}) => {
  await page.goto('/#certifications')
  const nav = page.getByRole('navigation', {
    name: 'Primary',
    includeHidden: true,
  })
  const certifications = nav.getByRole('link', {
    name: 'Certifications',
    exact: true,
    includeHidden: true,
  })
  await expect(certifications).toHaveAttribute('aria-current', 'location')
  await expect(certifications).toHaveAttribute('href', '#certifications')
  if (isMobile) await page.getByLabel('Menu', { exact: true }).tap()
  await certifications.click()
  await expect(page.locator('#certifications')).toBeFocused()
  await page.getByRole('link', { name: 'View all certifications' }).click()
  await expect(page).toHaveURL(catalog)
  await expect(certifications).toHaveAttribute('aria-current', 'page')
  await expect(certifications).toHaveAttribute('href', catalog)
  const credentialLink = page.getByRole('link', {
    name: 'View details for CKAD',
  })
  if (!isMobile) {
    const [tab] = await Promise.all([
      context.waitForEvent('page'),
      credentialLink.click({ modifiers: ['ControlOrMeta'] }),
    ])
    await expect(tab).toHaveURL(detail)
    await tab.close()
    await expect(page).toHaveURL(catalog)
  }
  await credentialLink.click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(certifications).toHaveAttribute('aria-current', 'page')
  await page.reload()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://alvarorg.com' + detail,
  )
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Certifications',
  )
  await page.goBack()
  await expect(page).toHaveURL('/#certifications')
  await expect(certifications).toHaveAttribute('aria-current', 'location')
  for (const missing of [
    '/certifications/cka/',
    '/certifications/CKAD/',
    '/certifications/bad_id/',
    '/certifications/ckad/extra/',
  ]) {
    const response = await request.get(missing)
    expect(response.status(), missing).toBe(404)
    expect(await response.text()).toContain('Page not found')
  }
})

test('operates every roadmap disclosure with keyboard or touch and reflows the path', async ({
  page,
  isMobile,
}) => {
  await page.clock.setFixedTime(new Date('2027-02-14T20:00:00Z'))
  await page.goto(journey)
  const region = page.getByRole('region', { name: 'Journey to Kubestronaut' })
  await expect(region.getByText(progress)).toBeVisible()
  const required = region.getByRole('list', { name: 'Required certifications' })
  await expect(required.getByRole('listitem')).toHaveCount(5)
  const states = [
    ['CKAD', /^CKAD · Earned · Active$/],
    ['CKA', /In progress/],
    ['CKS', /Planned/],
    ['KCNA', /Planned/],
    ['KCSA', /Planned/],
    ['CKNE', /Upcoming requirement/],
  ] as const
  for (const [code, status] of states) {
    const summary = region.getByLabel(new RegExp(`^${code} · `))
    await expect(summary).toHaveAttribute('aria-label', status)
    expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    if (isMobile) await summary.tap()
    else {
      await summary.focus()
      await summary.press('Enter')
      await expect(summary).toBeFocused()
    }
    await expect(summary.locator('..')).toHaveJSProperty('open', true)
    const program = region.getByRole('link', {
      name: `Official program for ${code}`,
      exact: true,
    })
    await expect(program).toHaveAttribute(
      'href',
      `https://www.cncf.io/training/certification/${code.toLowerCase()}/`,
    )
    await expect(
      region.getByRole('link', { name: `${code} details`, exact: true }),
    ).toHaveCount(code === 'CKAD' ? 1 : 0)
    if (isMobile) await summary.tap()
    else await summary.press('Space')
    await expect(program).toBeHidden()
  }
  const semantic = await required.ariaSnapshot()
  expect(semantic).toContain('CKAD')
  expect(semantic).toContain('In progress')
  if (!isMobile) {
    await page.setViewportSize({ width: 320, height: 844 })
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await region.getByText('CKA', { exact: true }).click()
    await expect(
      region.getByRole('link', {
        name: 'Official program for CKA',
        exact: true,
      }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
    await page.setViewportSize({ width: 640, height: 844 })
    await page.evaluate(() => {
      document.documentElement.style.zoom = '2'
    })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(640)
  }
})

test('hydrates an earlier snapshot after cutover and updates an open tab at UTC midnight', async ({
  page,
  request,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (/hydration/i.test(message.text())) errors.push(message.text())
  })
  const raw = await (await request.get(catalog)).text()
  const staticDate = /Progress as of <time datetime="([\d-]+)"/.exec(raw)?.[1]
  expect(staticDate).toBeTruthy()
  expect(raw).toContain('Through February 14, 2027')
  expect(raw).toContain('From February 15, 2027')
  if (staticDate! < '2027-02-15') expect(raw).toMatch(/1 of 5<\/strong>/)
  await page.clock.install({ time: new Date('2027-02-14T23:59:30Z') })
  await page.goto(journey)
  await expect(page.getByText(progress)).toBeVisible()
  await expect(
    page.locator('#kubestronaut time[datetime="2027-02-14"]'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Quick access' })).toBeVisible()
  await expect(
    page.getByText('February 15, 2027', { exact: true }),
  ).toBeVisible()
  await page.clock.fastForward(31_000)
  await expect(
    page.getByText(/1\s+of\s+6 required certifications earned/),
  ).toBeVisible()
  const nodes = page.getByRole('list', { name: 'Required certifications' })
  await expect(nodes.getByRole('listitem')).toHaveCount(6)
  await expect(nodes.getByText('CKNE', { exact: true })).toHaveCount(1)
  await expect(
    page.getByText('Upcoming requirement', { exact: true }),
  ).toHaveCount(0)
  await page.reload()
  await expect(
    page.getByText(/1\s+of\s+6 required certifications earned/),
  ).toBeVisible()
  await page.goto('/')
  await expect(
    page.getByText(/1 of 6 required certifications earned/),
  ).toBeVisible()
  await page.clock.setSystemTime(new Date('2027-02-16T09:00:00Z'))
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  )
  await expect(
    page.locator('#certifications time[datetime="2027-02-16"]'),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test('finds earned credentials through Quick access, terminal aliases and résumé', async ({
  page,
}) => {
  await page.goto('/resume/')
  const resume = page.locator('[data-resume-document]')
  await expect(
    resume.getByRole('heading', { name: 'Certifications', exact: true }),
  ).toBeVisible()
  await expect(
    resume.getByRole('heading', { name: 'Education', exact: true }),
  ).toBeVisible()
  await expect(resume.getByRole('link', { name: title })).toHaveAttribute(
    'href',
    detail,
  )
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Quick access' }).click()
  const search = dialog.getByRole('combobox')
  for (const [query, name] of [
    ['certifications', 'Certifications'],
    ['kubestronaut', 'Journey to Kubestronaut'],
    ['CKAD', title],
  ] as const) {
    await search.fill(query)
    await expect(
      dialog.getByRole('option', { name, exact: true }),
    ).toBeVisible()
  }
  await search.press('Enter')
  await expect(page).toHaveURL(detail)
  await expect(
    page.getByRole('heading', { level: 1, name: title }),
  ).toBeFocused()
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Open terminal' })
    .click()
  const command = dialog.getByRole('textbox')
  for (const value of ['certifications', 'kubectl get certifications']) {
    await command.fill(value)
    await command.press('Enter')
  }
  const links = dialog.getByRole('link', { name: title })
  await expect(links).toHaveCount(2)
  await expect(links.first()).toHaveAttribute('href', detail)
  await expect(
    dialog.getByRole('link', { name: 'Journey to Kubestronaut' }).first(),
  ).toHaveAttribute('href', journey)
  await dialog
    .getByRole('link', { name: 'Journey to Kubestronaut' })
    .last()
    .click()
  await expect(page).toHaveURL(journey)
  await expect(page.locator('#kubestronaut')).toBeFocused()
})
