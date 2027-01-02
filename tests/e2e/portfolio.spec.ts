import { expect, test, type Page } from '@playwright/test'
import portfolio from '../../content/en/portfolio.json' with { type: 'json' }

const projects = portfolio.projects
const detailPath = (slug: string) => `/projects/${slug}/`
const catalogList = (page: Page) =>
  page.getByRole('list', { name: 'Project results' })
const catalogTitles = (page: Page) =>
  catalogList(page).getByRole('heading', { level: 2 })

test.describe('script-free portfolio', () => {
  test.use({ javaScriptEnabled: false })

  test('links the homepage, catalog, résumé and all six static case studies', async ({
    page,
    request,
  }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Résumé', exact: true }).click()
    await expect(page).toHaveURL(/\/resume\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      portfolio.profile.displayName,
    )
    await expect(page.locator('.resume-summary')).toHaveText(
      'I build internal developer platforms, automate software delivery and operate scalable cloud and AI infrastructure. Currently working on AI infrastructure at Unicaja.',
    )
    await expect(
      page.getByRole('heading', { name: 'Selected projects', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: /open source/i }),
    ).toHaveCount(0)
    await expect(page.getByRole('link', { name: /view PR/i })).toHaveCount(0)
    await expect(page.locator('.resume-skills dd')).toHaveText([
      'AWS, Google Cloud, Kubernetes, Terraform, Helm',
      'GitOps, Argo CD, GitHub Actions, Prometheus, Grafana',
      'GPU-backed inference, Model serving, AI gateways',
      'Java, Spring, Go, PostgreSQL, Elasticsearch',
      'English, Spanish',
    ])
    await expect(
      page.getByRole('list', { name: 'Selected projects' }).getByRole('link'),
    ).toHaveText(projects.slice(0, 3).map(({ title }) => title))
    await expect(page.getByRole('button', { name: 'Print' })).toHaveCount(0)
    await expect(
      page.getByRole('link', { name: 'Download PDF' }),
    ).toHaveAttribute('href', '/resume.pdf')
    const pdf = await request.get('/resume.pdf')
    expect(pdf.ok()).toBe(true)
    expect(pdf.headers()['content-type']).toContain('application/pdf')
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')
    await page.getByRole('link', { name: 'Back to home' }).click()
    await page.getByRole('link', { name: 'Explore my GitOps thesis' }).click()
    await expect(page).toHaveURL(/\/projects\/multicloud-gitops\/$/)
    await page
      .getByRole('banner')
      .getByRole('link', { name: 'Home' })
      .first()
      .click()
    await page.getByRole('link', { name: 'Local PVC Exporter' }).click()
    await expect(page).toHaveURL(/\/projects\/local-pvc-exporter\/$/)
    await page
      .getByRole('banner')
      .getByRole('link', { name: 'Home' })
      .first()
      .click()
    await page.getByRole('link', { name: 'All projects', exact: true }).click()
    await expect(page).toHaveURL(/\/projects\/$/)
    await expect(page.getByRole('search')).toHaveCount(0)
    await expect(catalogTitles(page)).toHaveText(
      projects.map(({ title }) => title),
    )

    for (const [index, project] of projects.entries()) {
      await catalogList(page)
        .getByRole('link', { name: project.title, exact: true })
        .click()
      await expect(page).toHaveURL(new RegExp(`${detailPath(project.slug)}$`))
      const article = page.getByRole('article')
      await expect(article.getByRole('heading', { level: 1 })).toHaveText(
        project.title,
      )
      await expect(article.getByRole('heading', { level: 2 })).toHaveText([
        'Overview',
        'Problem',
        'My role',
        'Solution',
        'Decision',
        'Trade-off',
        'Limitations',
        'Evidence',
        ...(portfolio.education.some((degree) =>
          degree.projectSlugs?.includes(project.slug),
        )
          ? ['Academic context']
          : []),
      ])
      const sourceName =
        project.source.kind === 'org'
          ? 'View GitHub organization'
          : 'View on GitHub'
      await expect(
        article.getByRole('link', { name: sourceName, exact: true }),
      ).toHaveAttribute('href', project.source.url)
      const evidence = article.locator('#evidence').getByRole('link')
      expect(await evidence.count()).toBeGreaterThan(0)
      for (const link of await evidence.all()) {
        await expect(link).toHaveAttribute('href', /^https:\/\/github\.com\//)
      }
      const next = projects[(index + 1) % projects.length]!
      const nextLink = article.getByRole('link', {
        name: `Next project ${next.title}`,
      })
      await expect(nextLink).toHaveAttribute('href', detailPath(next.slug))
      if (index === projects.length - 1) {
        await nextLink.click()
        await expect(page).toHaveURL(/\/projects\/local-pvc-exporter\/$/)
      }
      await page.getByRole('link', { name: 'Back to projects' }).click()
      await expect(catalogTitles(page)).toHaveCount(6)
    }
    const query = await page.goto('/projects/?q=pvc&tech=go')
    expect(query?.status()).toBe(200)
    expect(await query!.text()).toContain('MowerCare')
    await expect(catalogTitles(page)).toHaveCount(6)
    expect((await request.get('/projects/missing/')).status()).toBe(404)
  })
})

test('filters the catalog, handles pasted and malformed URLs, and restores browser history', async ({
  page,
}) => {
  await page.goto('/projects/')
  const search = page.getByRole('searchbox', { name: 'Search projects' })
  const tech = page.getByRole('combobox', { name: 'Technology' })
  const count = page.getByRole('status')
  await expect(count).toHaveText('6 projects')
  const historyLength = await page.evaluate(() => history.length)

  await search.pressSequentially('PVC')
  await expect(catalogTitles(page)).toHaveText(['Local PVC Exporter'])
  await expect(page).toHaveURL(/\?q=PVC$/)
  await expect(count).toHaveText('1 project')
  expect(await page.evaluate(() => history.length)).toBe(historyLength)

  await tech.selectOption('java')
  await expect(count).toHaveText('0 projects')
  await expect(
    page.getByRole('heading', { name: 'No matching projects' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show all projects' }).click()
  await expect(page).toHaveURL(/\/projects\/$/)
  await expect(search).toBeFocused()
  await expect(count).toHaveText('6 projects')
  await tech.selectOption('kubernetes')
  await expect(catalogTitles(page)).toHaveText([
    'Local PVC Exporter',
    'Multicloud GitOps Platform',
    'KubeWattch',
  ])
  await page.goBack()
  await expect(count).toHaveText('6 projects')
  await page.goForward()
  await expect(count).toHaveText('3 projects')

  const direct = '/projects/?q=g%C3%B3&tech=prometheus'
  await page.goto(direct)
  await expect(catalogTitles(page)).toHaveText([
    'Local PVC Exporter',
    'KubeWattch',
  ])
  await page.reload()
  await expect(search).toHaveValue('gó')
  await expect(tech).toHaveValue('prometheus')

  const card = catalogList(page).getByRole('link', { name: 'KubeWattch' })
  await card.scrollIntoViewIfNeeded()
  const previousY = await page.evaluate(() => scrollY)
  await card.click()
  await expect(page).toHaveURL(/\/projects\/kubewattch\/$/)
  const back = page.getByRole('link', { name: 'Back to projects' })
  expect(decodeURIComponent((await back.getAttribute('href'))!)).toBe(
    '/projects/?q=gó&tech=prometheus',
  )
  await page.goBack()
  await expect(catalogTitles(page)).toHaveText([
    'Local PVC Exporter',
    'KubeWattch',
  ])
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(previousY)
  await page.goForward()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('KubeWattch')
  await back.click()
  await expect(count).toHaveText('2 projects')

  await page.goto('/projects/?tech=Spring+Boot')
  await expect(page).toHaveURL(/\?tech=spring-boot$/)
  await expect(catalogTitles(page)).toHaveText(['MowerCare'])
  await page.goto('/projects/?q=pvc&q=go&tech=unknown')
  await expect(page).toHaveURL(/\/projects\/$/)
  await expect(count).toHaveText('6 projects')
  await page.goto('/projects/?q=%E0%A4%A&tech=%zz')
  await expect(count).toHaveText('0 projects')
  await expect(tech).toHaveValue('')
  await search.fill('<img src=x>')
  await expect(search).toHaveValue('<img src=x>')
  await expect(page.locator('img[src="x"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page).toHaveURL(/\/projects\/$/)
})

test('navigates from nested routes, preserves theme in-app and downloads and prints the résumé', async ({
  page,
  context,
  isMobile,
  baseURL,
}) => {
  const errors: string[] = []
  const remote: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Hydration'))
      errors.push(message.text())
  })
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin)
      remote.push(request.url())
  })

  await page.goto('/projects/openlicensd/')
  const menu = page.locator('summary')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  await expect(
    page.getByRole('link', { name: 'Back to projects' }),
  ).toHaveAttribute('href', '/projects/')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.getByRole('link', { name: 'Back to top' }).click()
  await expect(page).toHaveURL(/\/projects\/openlicensd\/#home$/)
  if (isMobile) await menu.click()
  await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  const experience = nav.getByRole('link', { name: 'Experience' })
  await expect(experience).toHaveAttribute('href', '/experience/')
  await experience.click()
  await expect(page).toHaveURL('/experience/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Professional experience' }),
  ).toBeFocused()
  if (isMobile) await expect(nav).toBeHidden()
  await expect(page.locator('html')).toHaveClass('light')

  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page).toHaveURL('/#experience')
  const resumeLink = page.getByRole('link', { name: 'Résumé', exact: true })
  if (!isMobile) {
    const [newTab] = await Promise.all([
      context.waitForEvent('page'),
      resumeLink.click({ modifiers: ['ControlOrMeta'] }),
    ])
    await newTab.waitForLoadState()
    await expect(newTab).toHaveURL(/\/resume\/$/)
    await expect(page).toHaveURL('/#experience')
    await newTab.close()
  }
  await resumeLink.click()
  await page
    .getByRole('dialog', { name: 'Résumé' })
    .getByRole('link', { name: 'Open full résumé' })
    .click()
  await expect(page).toHaveURL(/\/resume\/$/)
  await expect(page.locator('html')).toHaveClass('light')
  if (isMobile) await menu.click()
  await expect(nav.locator('[aria-current]')).toHaveCount(0)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download PDF' }).click(),
  ])
  expect(download.suggestedFilename()).toBe(
    'Alvaro-Rodriguez-Gonzalez-Resume.pdf',
  )
  expect(await download.failure()).toBeNull()

  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printRequested = 'true'
    }
  })
  await page.getByRole('button', { name: 'Print', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-print-requested',
    'true',
  )
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.site-header')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Download PDF' })).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.emulateMedia({ media: 'screen' })
  await page.reload()
  await expect(page.locator('html')).toHaveClass('light')
  await page
    .getByRole('banner')
    .getByRole('link', { name: 'Home' })
    .first()
    .click()
  await expect(page).toHaveURL(/\/$/)
  expect(remote).toEqual([])
  expect(errors).toEqual([])
})
