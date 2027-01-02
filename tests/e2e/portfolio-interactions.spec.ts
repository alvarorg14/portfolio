import { expect, test, type Page } from '@playwright/test'
import portfolio from '../../content/en/portfolio.json' with { type: 'json' }

const dialog = (page: Page) => page.getByRole('dialog')
const palette = (page: Page) =>
  page.getByRole('button', { name: 'Quick access' })
const terminal = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Open terminal' })
const close = (page: Page) =>
  dialog(page).getByRole('button', { name: 'Close', exact: true })
const search = (page: Page) =>
  dialog(page).getByRole('combobox', { name: 'Search portfolio' })
const command = (page: Page) =>
  dialog(page).getByRole('textbox', { name: 'Terminal command' })
const titles = portfolio.projects.map(({ title }) => title)
const urlState = (page: Page) =>
  page.evaluate(() => ({
    url: location.href,
    historyLength: history.length,
    canonical: document.querySelector<HTMLLinkElement>('link[rel=canonical]')
      ?.href,
    title: document.title,
  }))

async function openHome(page: Page) {
  await page.goto('/')
  await expect(palette(page)).toBeVisible()
}

test('contains focus for each dialog and restores the trigger and page position', async ({
  page,
}) => {
  await openHome(page)
  const cases = [
    {
      trigger: page.getByRole('button', { name: 'Kubernetes', exact: true }),
      label: 'Kubernetes',
      action: 'Explore Multicloud GitOps',
    },
    {
      trigger: page.getByRole('link', {
        name: 'Local PVC Exporter',
        exact: true,
      }),
      label: 'Local PVC Exporter',
      action: 'Read case study',
    },
    {
      trigger: page.getByRole('link', { name: 'Résumé', exact: true }),
      label: 'Résumé',
      action: 'Open full résumé',
    },
    {
      trigger: palette(page),
      label: 'Quick access',
      action: 'Search portfolio',
    },
    {
      trigger: terminal(page),
      label: 'Portfolio terminal',
      action: 'Terminal command',
    },
  ]
  for (const { trigger, label, action } of cases) {
    await trigger.scrollIntoViewIfNeeded()
    await trigger.focus()
    const previous = await page.evaluate(() => scrollY)
    const state = await urlState(page)
    await trigger.press('Enter')
    await expect(dialog(page)).toHaveAccessibleName(label)
    const input = dialog(page).getByRole(
      label === 'Quick access' ? 'combobox' : 'textbox',
      { name: action },
    )
    if (['Quick access', 'Portfolio terminal'].includes(label)) {
      await expect(input).toBeFocused()
    } else {
      await expect(
        dialog(page).getByRole('link', { name: action }),
      ).toBeVisible()
      await expect(
        dialog(page).getByRole('heading', { name: label, exact: true }),
      ).toBeFocused()
    }
    await expect(page.locator('#home')).toHaveAttribute('inert', '')
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
    await close(page).focus()
    await trigger.evaluate((element) => (element as HTMLElement).focus())
    await expect(close(page)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog(page).locator(':focus')).toHaveCount(1)
    await expect(close(page)).not.toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.locator('#home')).not.toHaveAttribute('inert')
    expect(await page.evaluate(() => scrollY)).toBe(previous)
    expect(await urlState(page)).toEqual(state)

    await trigger.press('Enter')
    await expect(dialog(page)).toHaveAccessibleName(label)
    const bounds = (await dialog(page).boundingBox())!
    await page.mouse.move(bounds.x + 5, bounds.y + 10)
    await page.mouse.down()
    await page.mouse.move(2, 2)
    await page.mouse.up()
    await expect(dialog(page)).toBeVisible()
    await page.mouse.click(2, 2)
    await expect(dialog(page)).toHaveCount(0)
    await expect(trigger).toBeFocused()
    expect(await urlState(page)).toEqual(state)
  }
})

test('distinguishes a backdrop press from a drag, and dismisses on history changes', async ({
  page,
}) => {
  await page.goto('/#projects')
  await expect(palette(page)).toBeVisible()
  await page.getByRole('link', { name: 'Back to top' }).click()
  await expect(page).toHaveURL(/#home$/)
  await terminal(page).click()
  await expect(command(page)).toBeFocused()
  const bounds = (await dialog(page).boundingBox())!
  await page.mouse.move(bounds.x + 7, bounds.y + 12)
  await page.mouse.down()
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect(dialog(page)).toBeVisible()
  await page.mouse.click(2, 2)
  await expect(dialog(page)).toHaveCount(0)
  await expect(terminal(page)).toBeFocused()
  await terminal(page).click()
  await page.goBack()
  await expect(page).toHaveURL(/#projects$/)
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/portfolio-modal-open/)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  await terminal(page).click()
  await expect(command(page)).toBeFocused()
  await close(page).click()
  await expect(terminal(page)).toBeFocused()
})

test('allows immediate dismissal and recovery when a lazy import is slow or fails', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Lazy import coverage uses the same Chromium engine.')
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await openHome(page)
  await page.waitForLoadState('networkidle')
  const baseline = [...requests]
  await terminal(page).click()
  await expect(command(page)).toBeFocused()
  const terminalRequest = requests.find(
    (url) =>
      !baseline.includes(url) && url.endsWith('.js') && !url.includes('entry'),
  )
  expect(terminalRequest).toBeDefined()

  let allow!: () => void
  const pause = new Promise<void>((resolve) => {
    allow = resolve
  })
  let intercepted!: () => void
  const interceptedRequest = new Promise<void>((resolve) => {
    intercepted = resolve
  })
  await page.route(terminalRequest!, async (route) => {
    intercepted()
    await pause
    await route.abort()
  })
  await openHome(page)
  await terminal(page).click()
  await interceptedRequest
  await expect(dialog(page).getByRole('status')).toHaveText('Loading…')
  await close(page).click()
  await expect(terminal(page)).toBeFocused()
  allow()
  await page.waitForLoadState('networkidle')
  await expect(dialog(page)).toHaveCount(0)
  await terminal(page).click()
  await expect(dialog(page).getByRole('status')).toHaveText(
    'This view could not load.',
  )
  await expect(
    dialog(page).getByRole('button', { name: 'Try again' }),
  ).toBeVisible()
  await close(page).click()
  await page.unroute(terminalRequest!)
  await openHome(page)
  await terminal(page).click()
  await expect(command(page)).toBeFocused()
})

test('opens exactly three layer controls and follows their destinations', async ({
  page,
  context,
  isMobile,
}) => {
  await openHome(page)
  const stack = page.locator('.platform-stack')
  await expect(stack.getByRole('button')).toHaveText([
    'Kubernetes',
    'AI inference',
    'Compute',
  ])
  const cases = [
    [
      'Kubernetes',
      'Explore Multicloud GitOps',
      '/projects/multicloud-gitops/',
      'desired state',
    ],
    ['AI inference', 'View my experience', '/#experience', 'first token'],
    [
      'Compute',
      'Explore Local PVC Exporter',
      '/projects/local-pvc-exporter/',
      'disk pressure',
    ],
  ] as const
  for (const [index, [name, action, href, copy]] of cases.entries()) {
    const button = stack.getByRole('button', { name })
    await button.focus()
    if (!isMobile)
      await expect(stack).toHaveAttribute('data-active', `l${index}`)
    await button.press(index === 0 ? 'Space' : 'Enter')
    await expect(dialog(page)).toHaveAccessibleName(name)
    await expect(dialog(page)).toContainText(copy)
    const evidence = dialog(page).getByRole('link', { name: action })
    await expect(evidence).toHaveAttribute('href', href)
    if (index === 1) {
      await expect(
        dialog(page)
          .getByRole('list', { name: 'Technologies' })
          .getByRole('listitem'),
      ).toHaveText(['LiteLLM', 'vLLM', 'GPUs'])
      await expect(dialog(page).getByRole('link')).toHaveCount(1)
      await expect(dialog(page)).not.toContainText('I co-authored')
      await page.keyboard.press('Escape')
      await expect(button).toBeFocused()
      await button.press('Enter')
      if (!isMobile) {
        const [newTab] = await Promise.all([
          context.waitForEvent('page'),
          evidence.click({ modifiers: ['ControlOrMeta'] }),
        ])
        await expect(newTab).toHaveURL(/#experience$/)
        await expect(dialog(page)).toBeVisible()
        await expect(page).toHaveURL('/')
        await newTab.close()
      }
      if (isMobile) await evidence.tap()
      else await evidence.press('Enter')
    } else await evidence.click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(dialog(page)).toHaveCount(0)
    if (index === 1) {
      await expect(page.locator('#experience')).toBeFocused()
      await expect(page.locator('#experience-heading')).toBeInViewport()
      await page.goBack()
      await expect(page).toHaveURL('/')
      await expect(dialog(page)).toHaveCount(0)
    } else await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await openHome(page)
  }
  await stack.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  const box = (await stack.locator('svg.stack-hit-areas').boundingBox())!
  for (const [index, y] of [141, 307, 393].entries()) {
    const name = cases[index]![0]
    const point = {
      x: box.x + box.width / 2,
      y: box.y + box.height * (y / 540),
    }
    if (isMobile) await page.touchscreen.tap(point.x, point.y)
    else await page.mouse.click(point.x, point.y)
    await expect(dialog(page)).toHaveAccessibleName(name)
    await close(page).click()
    const label = stack.getByRole('button', { name })
    if (isMobile) await label.tap()
    else await label.click()
    await expect(dialog(page)).toHaveAccessibleName(name)
    await close(page).click()
  }
})

test('expands in place, previews all six projects and preserves ordinary link behavior', async ({
  page,
  context,
  isMobile,
}) => {
  await openHome(page)
  const first = page.getByRole('link', { name: titles[0], exact: true })
  await first.evaluate((node) => {
    node.setAttribute('data-preserved', 'yes')
  })
  const expand = page.getByRole('button', { name: 'All projects', exact: true })
  await expand.click()
  const collapse = page.getByRole('button', { name: 'Featured only' })
  await expect(collapse).toHaveAttribute('aria-expanded', 'true')
  await expect(collapse).toBeFocused()
  await expect(first).toHaveAttribute('data-preserved', 'yes')
  await expect(page.locator('#featured-grid h3')).toHaveText(titles)
  await expect(
    page.getByRole('link', { name: 'Open project catalog' }),
  ).toHaveAttribute('href', '/projects/')
  for (const project of portfolio.projects) {
    const card = page.getByRole('link', { name: project.title, exact: true })
    await card.click()
    await expect(dialog(page)).toHaveAccessibleName(project.title)
    await expect(dialog(page)).toContainText(project.summary)
    await expect(
      dialog(page)
        .getByRole('list', { name: 'Technologies' })
        .getByRole('listitem'),
    ).toHaveText(project.technologies)
    await expect(
      dialog(page).getByRole('link', { name: 'Read case study' }),
    ).toHaveAttribute('href', `/projects/${project.slug}/`)
    const source =
      project.source.kind === 'org'
        ? 'View thesis organization on GitHub'
        : 'View on GitHub'
    await expect(
      dialog(page).getByRole('link', { name: source }),
    ).toHaveAttribute('href', project.source.url)
    await close(page).click()
    await expect(card).toBeFocused()
    await expect(collapse).toHaveAttribute('aria-expanded', 'true')
  }
  await collapse.click()
  await expect(expand).toBeFocused()
  await expect(page.locator('#featured-grid h3')).toHaveText(titles.slice(0, 3))
  if (!isMobile) {
    const [tab] = await Promise.all([
      context.waitForEvent('page'),
      first.click({ modifiers: ['ControlOrMeta'] }),
    ])
    await expect(tab).toHaveURL(/\/projects\/local-pvc-exporter\/$/)
    await expect(dialog(page)).toHaveCount(0)
    await tab.close()
  }
  await first.click()
  await dialog(page).getByRole('link', { name: 'Read case study' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('downloads the résumé and follows local project links from the preview', async ({
  page,
}) => {
  await openHome(page)
  await page.getByRole('link', { name: 'Résumé', exact: true }).click()
  await expect(dialog(page)).toHaveAccessibleName('Résumé')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(
    dialog(page).getByRole('heading', { name: portfolio.profile.displayName }),
  ).toBeVisible()
  await expect(
    dialog(page).getByRole('heading', {
      name: 'Selected projects',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    dialog(page).getByRole('link', { name: /view PR/i }),
  ).toHaveCount(0)
  await expect(dialog(page).locator('.resume-summary')).toContainText(
    'operate scalable cloud and AI infrastructure. Currently working on AI infrastructure at Unicaja.',
  )
  await expect(
    dialog(page).getByText('AWS, Google Cloud, Kubernetes, Terraform, Helm', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    dialog(page).getByText(
      'GitOps, Argo CD, GitHub Actions, Prometheus, Grafana',
      { exact: true },
    ),
  ).toBeVisible()
  const thesis = dialog(page).getByRole('link', {
    name: 'Multicloud GitOps Platform',
    exact: true,
  })
  expect(await thesis.count()).toBe(2)
  for (const link of await thesis.all())
    await expect(link).toHaveAttribute('href', '/projects/multicloud-gitops/')
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    dialog(page).getByRole('link', { name: 'Download PDF' }).click(),
  ])
  expect(pdf.suggestedFilename()).toBe('Alvaro-Rodriguez-Gonzalez-Resume.pdf')
  expect(await pdf.failure()).toBeNull()
  await thesis.first().click()
  await expect(page).toHaveURL(/\/projects\/multicloud-gitops\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('searches and navigates from a filtered catalog and preserves its return history', async ({
  page,
}) => {
  await page.goto('/projects/?q=go&tech=prometheus')
  const catalogSearch = page.getByRole('searchbox', { name: 'Search projects' })
  await catalogSearch.press('Control+k')
  await expect(dialog(page)).toHaveCount(0)
  await palette(page).focus()
  await page.keyboard.press('Control+k')
  await expect(search(page)).toBeFocused()
  await search(page).fill('alvaro')
  await expect(dialog(page).getByRole('option')).toHaveText(['Home'])
  for (const query of ['open source', 'litellm']) {
    await search(page).fill(query)
    await expect(dialog(page).getByRole('option')).toHaveCount(0)
  }
  await search(page).fill('projects')
  await expect(
    dialog(page).getByRole('option', { name: 'Open project catalog' }),
  ).toBeVisible()
  await expect(
    dialog(page).getByRole('option', { name: 'Featured projects' }),
  ).toBeVisible()
  await search(page).fill('spring    boot')
  await expect(dialog(page).getByRole('option')).toHaveText(['MowerCare'])
  await search(page).fill('KUBERNETES')
  await expect(
    dialog(page).getByRole('group', { name: 'Projects' }).getByRole('option'),
  ).toHaveText([
    'Local PVC Exporter',
    'Multicloud GitOps Platform',
    'KubeWattch',
  ])
  await search(page).fill('<img src=x>')
  await expect(dialog(page).getByRole('status')).toHaveText(
    'No matching results',
  )
  await search(page).press('Enter')
  await expect(dialog(page)).toBeVisible()
  await dialog(page).getByRole('button', { name: 'Clear search' }).click()
  await expect(search(page)).toBeFocused()
  await search(page).fill('kube')
  const initiallySelected = await search(page).getAttribute(
    'aria-activedescendant',
  )
  await search(page).press('ArrowDown')
  await expect(search(page)).not.toHaveAttribute(
    'aria-activedescendant',
    initiallySelected!,
  )
  await search(page).press('ArrowUp')
  await expect(search(page)).toHaveAttribute(
    'aria-activedescendant',
    initiallySelected!,
  )
  await search(page).fill('kubewattch')
  await search(page).press('Enter')
  await expect(page).toHaveURL(/\/projects\/kubewattch\/$/)
  await expect(
    page.getByRole('heading', { name: 'KubeWattch', level: 1 }),
  ).toBeFocused()
  const back = page.getByRole('link', { name: 'Back to projects' })
  await expect(back).toHaveAttribute('href', '/projects/?q=go&tech=prometheus')
  await page.goBack()
  await expect(
    page.getByRole('list', { name: 'Project results' }).getByRole('heading'),
  ).toHaveText(['Local PVC Exporter', 'KubeWattch'])
  await page.goForward()
  await back.click()
  await expect(page).toHaveURL(/\?q=go&tech=prometheus$/)
  await page.getByRole('link', { name: 'KubeWattch' }).click()
  await palette(page).click()
  await search(page).fill('experience')
  await search(page).press('Enter')
  await expect(page.getByRole('region', { name: 'Experience' })).toBeFocused()
})

test('applies theme and download actions and swaps to terminal in the same modal', async ({
  page,
}) => {
  await openHome(page)
  await palette(page).click()
  await expect(search(page)).toBeFocused()
  const originalDialog = await dialog(page).elementHandle()
  await search(page).fill('terminal')
  await search(page).press('Enter')
  await expect(command(page)).toBeFocused()
  expect(
    await originalDialog?.evaluate(
      (node) => node === document.querySelector('dialog[open]'),
    ),
  ).toBe(true)
  await expect(page.locator('#home')).toHaveAttribute('inert', '')
  await command(page).press('Control+k')
  await expect(dialog(page)).toHaveAccessibleName('Portfolio terminal')
  await command(page).fill('exit')
  await command(page).press('Enter')
  await expect(palette(page)).toBeFocused()
  await palette(page).click()
  await expect(search(page)).toHaveValue('')
  await search(page).fill('theme')
  await search(page).press('Enter')
  await expect(page.locator('html')).toHaveClass('light')
  await expect(palette(page)).toBeFocused()
  await palette(page).click()
  await search(page).fill('download pdf')
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    search(page).press('Enter'),
  ])
  expect(pdf.suggestedFilename()).toBe('Alvaro-Rodriguez-Gonzalez-Resume.pdf')
  await expect(dialog(page)).toHaveCount(0)
})

test('executes only local terminal commands and restores drafts, history and focus', async ({
  page,
  isMobile,
}) => {
  await openHome(page)
  const trigger = page
    .getByRole('contentinfo')
    .getByRole('button', { name: 'Open terminal' })
  await trigger.click()
  await expect(command(page)).toBeFocused()
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  const state = await urlState(page)
  const storage = () =>
    page.evaluate(() => [
      Object.entries(localStorage),
      Object.entries(sessionStorage),
    ])
  const before = await storage()
  const transcript = dialog(page).getByRole('region', {
    name: 'Command transcript',
  })
  async function run(value: string) {
    await command(page).fill(value)
    await command(page).press('Enter')
  }
  if (isMobile)
    await dialog(page)
      .getByRole('button', { name: 'Try kubectl get projects' })
      .tap()
  else
    await dialog(page)
      .getByRole('button', { name: 'Try kubectl get projects' })
      .click()
  await expect(transcript.getByRole('link')).toHaveText(titles)
  await run('  PROJECTS    --filter KUBERNETES ')
  await expect(
    transcript.locator('.terminal-entry').last().getByRole('link'),
  ).toHaveText([
    'Local PVC Exporter',
    'Multicloud GitOps Platform',
    'KubeWattch',
  ])
  await run('projects --filter spring boot')
  await expect(
    transcript.locator('.terminal-entry').last().getByRole('link'),
  ).toHaveText(['MowerCare'])
  await run('whoami')
  await expect(transcript).toContainText(
    'I build internal developer platforms, automate software delivery and operate scalable cloud and AI infrastructure. Currently working on AI infrastructure at Unicaja.',
  )
  await run('skills')
  await expect(transcript).toContainText(
    'Platform & Cloud: AWS, Google Cloud, Kubernetes, Terraform, Helm',
  )
  await expect(transcript).toContainText(
    'Delivery & Observability: GitOps, Argo CD, GitHub Actions, Prometheus, Grafana',
  )
  await run('kubectl get skills -o yaml')
  await expect(transcript.locator('pre')).toContainText('- "Kubernetes"')
  await run('<img src=x>')
  await expect(transcript).toContainText('<img src=x>')
  await expect(transcript.locator('img')).toHaveCount(0)
  await run('help'.padEnd(257))
  await expect(transcript).toContainText('limited to 256')
  await run('clear')
  await expect(transcript).toHaveCount(0)
  await expect(dialog(page).getByRole('status')).toBeEmpty()
  await command(page).fill('draft')
  await command(page).press('ArrowUp')
  await expect(command(page)).toHaveValue('clear')
  await command(page).press('ArrowUp')
  await expect(command(page)).toHaveValue('<img src=x>')
  await command(page).press('ArrowDown')
  await command(page).press('ArrowDown')
  await expect(command(page)).toHaveValue('draft')
  const after = await urlState(page)
  expect(after).toEqual(state)
  expect(requests).toEqual([])
  expect(await storage()).toEqual(before)
  await run('exit')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(command(page)).toBeFocused()
  await command(page).press('ArrowUp')
  await expect(command(page)).toHaveValue('exit')
  await close(page).click()
  await page.getByRole('link', { name: 'View projects' }).click()
  await trigger.click()
  await command(page).press('ArrowUp')
  await expect(command(page)).toHaveValue('')
})

test('caps terminal recall and transcript entries', async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    'History and transcript bounds are independent of viewport.',
  )
  await openHome(page)
  await terminal(page).click()
  await expect(command(page)).toBeFocused()
  // Keep the command corpus inside the browser to avoid hundreds of CDP round trips.
  await command(page).evaluate((element) => {
    const input = element as HTMLInputElement
    for (let index = 0; index < 105; index++) {
      input.value = `unknown-${index}`
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form?.requestSubmit()
    }
  })
  const transcript = dialog(page).getByRole('region', {
    name: 'Command transcript',
  })
  await expect(transcript.locator('.terminal-entry')).toHaveCount(100)
  await expect(transcript.locator('.terminal-entry').first()).toContainText(
    'unknown-5',
  )
  for (let index = 0; index < 51; index++) await command(page).press('ArrowUp')
  await expect(command(page)).toHaveValue('unknown-55')
})

test('tracks ordinary scrolling without changing URL and honors explicit and repeated anchors', async ({
  page,
  isMobile,
}) => {
  await openHome(page)
  const current = page.locator('#primary-navigation [aria-current]')
  await expect(current).toHaveText('Home')
  const state = await urlState(page)
  await expect(page.locator('#projects + #experience')).toHaveCount(1)
  await page.locator('#projects').evaluate((node) => node.scrollIntoView())
  await expect(current).toHaveText('Projects')
  await page.locator('#experience').evaluate((node) => node.scrollIntoView())
  await expect(current).toHaveText('Experience')
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  )
  await expect(current).toHaveText('About')
  expect(await urlState(page)).toEqual(state)
  await page.goto('/#education')
  await expect(current).toHaveText('Education')
  await page.keyboard.press('Control+Home')
  await expect(current).toHaveText('Home')
  if (isMobile) await page.locator('summary').click()
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Education' })
    .click()
  await expect(
    page.getByRole('region', { name: 'Education & certifications' }),
  ).toBeFocused()
  await expect(current).toHaveText('Education')
  expect((await urlState(page)).historyLength).toBe(state.historyLength + 1)
})

test('dismisses the mobile menu on outside activation, another tool and desktop resize', async ({
  page,
  isMobile,
}) => {
  if (!isMobile) await page.setViewportSize({ width: 390, height: 844 })
  await openHome(page)
  const menu = page.locator('summary')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  await menu.click()
  await expect(nav).toBeVisible()
  const toolTop = (await palette(page).boundingBox())!.y
  const navTop = (await nav.boundingBox())!.y
  expect(toolTop).toBeGreaterThanOrEqual(10)
  expect(navTop).toBe(65)
  await page.getByRole('link', { name: 'View projects' }).click()
  await expect(nav).toBeHidden()
  await expect(page).toHaveURL(/#projects$/)
  await menu.click()
  await palette(page).click()
  await expect(search(page)).toBeFocused()
  await close(page).click()
  await expect(nav).toBeHidden()
  await menu.click()
  await page.setViewportSize({ width: 1024, height: 844 })
  await expect(menu).toBeHidden()
  await page.setViewportSize({ width: 320, height: 844 })
  await expect(nav).toBeHidden()
  await expect(terminal(page)).toBeInViewport()
  await expect(palette(page)).toBeInViewport()
})

test('applies a saved choice before hydration and keeps it across deep links', async ({
  page,
}) => {
  const warnings: string[] = []
  page.on('pageerror', (error) => warnings.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('Hydration')) warnings.push(message.text())
  })
  await openHome(page)
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  let release!: () => void
  const pause = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(/\/_nuxt\/.*\.js$/, async (route) => {
    await pause
    await route.continue()
  })
  try {
    await page.goto('/projects/kubewattch/', { waitUntil: 'commit' })
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(248, 250, 255)',
    )
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute(
      'content',
      '#f8faff',
    )
    await expect(palette(page)).toHaveCount(0)
  } finally {
    release()
  }
  await expect(palette(page)).toBeVisible()
  await expect(page.locator('html')).toHaveClass('light')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveClass('dark')
  expect(warnings).toEqual([])
})

test('defaults to dark for invalid storage and keeps a working session when reads and writes fail', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('portfolio.theme', 'sepia')
  })
  await openHome(page)
  await expect(page.locator('html')).toHaveClass('dark')
  expect(
    await page.evaluate(() => localStorage.getItem('portfolio.theme')),
  ).toBe('sepia')
  await page.addInitScript(() => {
    const blocked = () => {
      throw new Error('Storage disabled')
    }
    Object.defineProperty(Storage.prototype, 'getItem', { value: blocked })
    Object.defineProperty(Storage.prototype, 'setItem', { value: blocked })
  })
  await openHome(page)
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.getByRole('link', { name: 'Résumé', exact: true }).click()
  await dialog(page).getByRole('link', { name: 'Open full résumé' }).click()
  await expect(page.locator('html')).toHaveClass('light')
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute(
    'content',
    '#f8faff',
  )
  await page.reload()
  await expect(page.locator('html')).toHaveClass('dark')
})

test('keeps the homepage usable at the retired fragment', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  expect((await page.goto('/#open-source'))?.status()).toBe(200)
  await expect(page.locator('#open-source, #open-source-heading')).toHaveCount(
    0,
  )
  await expect(palette(page)).toBeVisible()
  await page.getByRole('link', { name: 'View projects' }).click()
  await expect(
    page.getByRole('region', { name: 'Featured projects' }),
  ).toBeFocused()
  expect(errors).toEqual([])
})
