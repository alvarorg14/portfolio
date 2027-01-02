import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const navigation = [
  'Home',
  'Projects',
  'Experience',
  'Certifications',
  'Education',
  'About',
]
const projects = [
  [
    'Local PVC Exporter',
    '/projects/local-pvc-exporter/',
    'local-pvc-exporter',
    '#549aff',
  ],
  ['OpenLicensd', '/projects/openlicensd/', 'openlicensd', '#51dfc4'],
  [
    'Multicloud GitOps Platform',
    '/projects/multicloud-gitops/',
    'multicloud-gitops',
    '#ac86ff',
  ],
] as const

const diagramName =
  'Four blue isometric server plates stacked from developer tools to physical and cloud hardware.'

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => document.documentElement.clientWidth),
  )
}

async function expectTheme(page: Page, theme: 'dark' | 'light') {
  const dark = theme === 'dark'
  await expect(page.locator('html')).toHaveClass(theme)
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    dark ? 'rgb(9, 12, 18)' : 'rgb(248, 250, 255)',
  )
  await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    'content',
    dark ? '#090c12' : '#f8faff',
  )
  await expect(page.locator('.brand svg')).toHaveCSS(
    'fill',
    dark ? 'rgb(244, 246, 251)' : 'rgb(16, 29, 49)',
  )
  await expect(page.getByRole('img', { name: diagramName })).toBeVisible()
  await expect(
    page.getByRole('button', {
      name: `Switch to ${dark ? 'light' : 'dark'} theme`,
    }),
  ).toBeVisible()
}

test.describe('prerendered page', () => {
  test.use({ javaScriptEnabled: false })

  test('renders and links to sections without JavaScript', async ({
    page,
    isMobile,
  }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    const html = await response!.text()
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    expect(html).toContain('Álvaro Rodríguez González')
    expect(html).not.toContain('Portfolio design system')
    expect(html).not.toContain('href="#"')
    const introduction = page.locator('.hero-intro')
    await expect(introduction).toHaveText(
      'I build internal developer platforms, automate software delivery and operate scalable cloud and AI infrastructure. Currently working on AI infrastructure at Unicaja.',
    )
    await expect(introduction.locator('strong')).toHaveText('Unicaja')
    const description =
      'Álvaro Rodríguez González builds internal developer platforms, automates software delivery and works on cloud and AI infrastructure at Unicaja.'
    for (const selector of [
      'meta[name="description"]',
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ])
      await expect(page.locator(selector)).toHaveAttribute(
        'content',
        description,
      )
    expect(
      JSON.parse(
        (await page
          .locator('script[type="application/ld+json"]')
          .textContent())!,
      ),
    ).toMatchObject({
      '@type': 'Person',
      description,
    })
    await expect(
      page.locator(
        '#open-source, #open-source-heading, a[href="/#open-source"]',
      ),
    ).toHaveCount(0)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Platform Engineer DevOps & AI',
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: /theme|quick access|open terminal/i }),
    ).toHaveCount(0)
    const stack = page.locator('.platform-stack')
    await expect(stack.getByRole('button')).toHaveCount(0)
    await expect(stack.locator('.stack-callout')).toHaveText([
      'L3 Developer Platform',
      'L2 AI Infrastructure',
      'L1 Infrastructure',
      'L0 Cloud & Bare Metal',
    ])
    await expect(stack.locator('.stack-preview, .stack-hit-areas')).toHaveCount(
      0,
    )
    const stackImage = stack.getByRole('img', { name: diagramName })
    await expect(stackImage).toHaveAttribute('width', '660')
    await expect(stackImage).toHaveAttribute('height', '540')
    await expect(stackImage).toHaveAttribute('fetchpriority', 'high')
    for (const selector of [
      'meta[property="og:image:alt"]',
      'meta[name="twitter:image:alt"]',
    ]) {
      await expect(page.locator(selector)).toHaveAttribute(
        'content',
        'Álvaro Rodríguez González, Platform Engineer, DevOps & AI, beside a four-layer platform illustration.',
      )
    }
    await expect(
      page.getByRole('link', { name: 'All projects' }),
    ).toHaveAttribute('href', '/projects/')
    await expect(page.getByRole('img', { name: diagramName })).toBeVisible()

    const header = page.getByRole('banner')
    const nav = header.getByRole('navigation', { name: 'Primary' })
    if (isMobile) {
      await expect(nav).toBeHidden()
      await header.locator('summary').click()
    }
    await expect(nav.getByRole('link')).toHaveText(navigation)
    await nav.getByRole('link', { name: 'Education' }).click()
    await expect(page).toHaveURL(/#education$/)
    await expect(
      page.getByRole('heading', { name: 'Education' }),
    ).toBeInViewport()

    await page.goto('/')
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('link', { name: 'Skip to content' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await page.getByRole('link', { name: 'View projects' }).click()
    await expect(page).toHaveURL(/#projects$/)
    const featured = page.getByRole('region', { name: 'Featured projects' })
    await expect(featured.getByRole('heading', { level: 2 })).toBeInViewport()
    for (const [title, href] of projects) {
      await expect(featured.getByRole('link', { name: title })).toHaveAttribute(
        'href',
        href,
      )
    }
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'Featured projects',
      'Experience',
      'Certifications',
      'Education',
      'About me',
    ])
  })
})

test('loads locally hosted assets and hydrates without errors', async ({
  page,
  request,
}) => {
  const errors: string[] = []
  const origins = new Set<string>()
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Hydration'))
      errors.push(message.text())
  })
  page.on('request', (request) => origins.add(new URL(request.url()).origin))

  await page.goto('/', { waitUntil: 'load' })
  await expectTheme(page, 'dark')
  await expectNoOverflow(page)
  const rendered = await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map((image) => {
        image.loading = 'eager'
        return image.decode()
      }),
    )
    const ids = [...document.querySelectorAll('[id]')].map(
      (element) => element.id,
    )
    return {
      families: [...document.fonts]
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family.replaceAll('"', '')),
      duplicateIds: ids.filter((id, index) => ids.indexOf(id) !== index),
      icons: [...document.querySelectorAll('.iconify')].map(
        (icon) => icon.matches('svg[viewBox]') && icon.childElementCount > 0,
      ),
      css: document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')
        ?.href,
      script: document.querySelector<HTMLScriptElement>(
        'script[type="module"][src]',
      )?.src,
    }
  })
  expect(rendered.families).toEqual(
    expect.arrayContaining(['Inter', 'DM Mono']),
  )
  expect(rendered.duplicateIds).toEqual([])
  expect(rendered.icons.length).toBeGreaterThan(10)
  expect(rendered.icons.every(Boolean)).toBe(true)

  const assets = [
    ['/fonts/inter-latin-variable.woff2', 'font/woff2'],
    ['/fonts/dm-mono-latin-400.woff2', 'font/woff2'],
    ['/images/portrait.webp', 'image/webp'],
    ['/images/platform-stack.svg', 'image/svg+xml'],
    ['/images/monogram.svg', 'image/svg+xml'],
    [rendered.css, 'text/css'],
    [rendered.script, 'javascript'],
  ] as const
  for (const [path, contentType] of assets) {
    expect(path).toBeTruthy()
    const asset = await request.get(path!)
    expect(asset.ok()).toBe(true)
    expect(asset.headers()['content-type']).toContain(contentType)
  }

  for (const [, , art, color] of projects) {
    const asset = await request.get(`/images/projects/${art}.svg`)
    expect(asset.ok()).toBe(true)
    expect(asset.headers()['content-type']).toContain('image/svg+xml')
    expect(await asset.text()).toContain(color)
  }
  expect([...origins]).toEqual([new URL(page.url()).origin])
  expect((await request.get('/missing-asset.js')).status()).toBe(404)
  expect(errors).toEqual([])
})

test('reserves the same stack and hero space before and after hydration', async ({
  page,
}) => {
  const { promise: scriptsReady, resolve: loadScripts } =
    Promise.withResolvers<boolean>()
  await page.route('**/_nuxt/*.js', async (route) => {
    await scriptsReady
    await route.continue()
  })
  const stack = page.locator('.platform-stack')
  const bounds = () =>
    Promise.all([
      stack.boundingBox(),
      stack.locator('img').boundingBox(),
      page.getByRole('heading', { name: 'Featured projects' }).boundingBox(),
    ])
  try {
    await page.goto('/', { waitUntil: 'commit' })
    await expect(stack.locator('span.stack-callout')).toHaveCount(4)
    await expect(stack.locator('.stack-callout').first()).toHaveCSS(
      'min-height',
      '44px',
    )
    await page.evaluate(() => document.fonts.ready)
    const before = await bounds()
    loadScripts(true)
    await expect(stack.getByRole('button')).toHaveCount(4)
    expect(await bounds()).toEqual(before)
  } finally {
    loadScripts(true)
  }
})

test('persists the selected theme across reloads', async ({ page }) => {
  await page.goto('/')
  const labels = page.locator('.stack-callout')
  await expect(labels.first()).toHaveCSS('color', 'rgb(244, 246, 251)')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expectTheme(page, 'light')
  await expect(labels.first()).toHaveCSS('color', 'rgb(16, 29, 49)')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expectTheme(page, 'dark')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.reload()
  await expectTheme(page, 'light')
})

test('supports keyboard navigation, active anchors and real destinations', async ({
  page,
  isMobile,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('button', { name: 'Switch to light theme' }),
  ).toBeVisible()
  const nav = page.locator('#primary-navigation')
  const menu = page.locator('summary')
  const experience = nav.getByRole('link', {
    name: 'Experience',
    includeHidden: true,
  })

  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'Skip to content' }),
  ).toBeFocused()
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveCSS(
    'outline-style',
    'solid',
  )
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Home' }).first(),
  ).toBeFocused()
  await page.keyboard.press('Tab')

  if (isMobile) {
    await expect(menu).toBeFocused()
    await expect(nav).toBeHidden()
    await page.keyboard.press('Enter')
    await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    await page.keyboard.press('Tab')
    await expect(nav.getByRole('link', { name: 'Home' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(nav).toBeHidden()
    await expect(menu).toBeFocused()
    await page.keyboard.press('Space')
    await expect(nav).toBeVisible()
  } else {
    await expect(nav.getByRole('link', { name: 'Home' })).toBeFocused()
    await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'location',
    )
  }

  await experience.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#experience$/)
  await expect(page.getByRole('region', { name: 'Experience' })).toBeFocused()
  await expect(
    page.getByRole('heading', { level: 2, name: 'Experience' }),
  ).toBeInViewport()
  if (isMobile) {
    await expect(nav).toBeHidden()
    await menu.click()
  }
  await expect(experience).toHaveAttribute('aria-current', 'location')

  await page.getByRole('link', { name: 'Back to top' }).click()
  await expect(page).toHaveURL(/#home$/)
  if (isMobile) await expect(nav).toBeHidden()
  await expect(
    nav.getByRole('link', { name: 'Home', includeHidden: true }),
  ).toHaveAttribute('aria-current', 'location')
  await page.goBack()
  await expect(experience).toHaveAttribute('aria-current', 'location')
  await page.getByRole('link', { name: 'View projects' }).click()
  await expect(
    page.getByRole('region', { name: 'Featured projects' }),
  ).toBeFocused()
  await expect(
    nav.getByRole('link', { name: 'Projects', includeHidden: true }),
  ).toHaveAttribute('aria-current', 'location')

  const featured = page.getByRole('region', { name: 'Featured projects' })
  await expect(featured.getByRole('heading', { level: 3 })).toHaveText(
    projects.map(([title]) => title),
  )
  await expect(featured.getByRole('link')).toHaveCount(3)
  for (const [title, href] of projects) {
    const card = featured.getByRole('link', { name: title })
    await expect(card).toHaveAttribute('href', href)
    await expect(card.locator('a, button')).toHaveCount(0)
  }
  await expect(
    featured.getByRole('button', { name: 'All projects' }),
  ).toHaveAttribute('aria-expanded', 'false')
  await expect(
    page.getByRole('link', { name: 'Explore my GitOps thesis' }),
  ).toHaveAttribute('href', projects[2][1])
  for (const link of await page
    .getByRole('link', { name: 'GitHub', exact: true })
    .all()) {
    await expect(link).toHaveAttribute('href', 'https://github.com/alvarorg14')
  }
  await expect(
    page.getByRole('link', { name: 'LinkedIn', exact: true }),
  ).toHaveAttribute('href', 'https://www.linkedin.com/in/alvarorg14/')
  await expect(
    page.getByRole('link', { name: 'Connect on LinkedIn' }),
  ).toHaveAttribute('href', 'https://www.linkedin.com/in/alvarorg14/')
})

test('reflows across the layout breakpoint and honors reduced motion and forced colors', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'CSS viewport sweep uses desktop Chromium with DPR 1.')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  for (const theme of ['dark', 'light'] as const) {
    await expectTheme(page, theme)
    for (const width of [
      320, 390, 768, 779, 780, 781, 900, 901, 1024, 1080, 1081, 1150, 1151,
      1348, 1440,
    ]) {
      await page.setViewportSize({ width, height: 925 })
      await expectNoOverflow(page)
      await expect(page.locator('summary')).toBeVisible({
        visible: width <= 780,
      })
    }
    await page.evaluate(() => {
      document.documentElement.style.zoom = '2'
    })
    await expectNoOverflow(page)
    await page.evaluate(() => {
      document.documentElement.style.zoom = ''
    })
    await page.getByRole('button', { name: /Switch to/ }).click()
  }

  const card = page.getByRole('link', { name: projects[0][0] })
  await card.hover()
  await expect(card).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(page.locator('.portfolio-gradient')).toHaveCSS(
    'background-image',
    'none',
  )
  await expect(page.getByRole('link', { name: 'View projects' })).toHaveCSS(
    'border-top-style',
    'solid',
  )
})
