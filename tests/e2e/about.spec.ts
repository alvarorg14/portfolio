import { expect, test, type Locator, type Page } from '@playwright/test'
import draft from '../../content/en/about.json' with { type: 'json' }
import portfolio from '../../content/en/portfolio.json' with { type: 'json' }
import review from '../unit/fixtures/about-review.json' with { type: 'json' }

const story = (page: Page) =>
  page.getByRole('main').getByRole('link', { name: review.home.cta.label })
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const primary = (page: Page) => page.locator('#primary-navigation')
const aboutNav = (page: Page) =>
  primary(page).getByRole('link', {
    name: 'About',
    exact: true,
    includeHidden: true,
  })
const menu = (page: Page) => page.getByLabel('Menu', { exact: true })
const quickAccess = (page: Page) =>
  page.getByRole('button', { name: 'Quick access' })

test.describe('script-free About', () => {
  test.use({ javaScriptEnabled: false })

  test('renders the full story, native navigation and contact links', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(primary(page).locator('a')).toHaveCount(6)
    await expect(aboutNav(page)).toHaveAttribute('href', review.header.home)
    const homeAbout = page.locator('#about')
    await expect(homeAbout.locator('p')).toHaveText(portfolio.profile.about)
    for (const { label, href } of review.articleLinks.slice(5, 7)) {
      await expect(
        homeAbout
          .locator('#contact')
          .getByRole('link', { name: label, exact: true }),
      ).toHaveAttribute('href', href)
    }

    await expect(story(page)).toHaveAttribute('href', review.home.cta.href)
    await story(page).click()
    await expect(page).toHaveURL(review.path)
    await expect(heading(page)).toHaveText(review.h1)
    const article = page.getByRole('main').getByRole('article')
    await expect(article.getByRole('heading')).toHaveText([
      review.h1,
      draft.origin.heading,
      draft.current.heading,
      draft.lab.heading,
      ...draft.lab.examples.map(({ question }) => question),
      draft.closing.heading,
    ])
    await expect(article.locator('p')).toHaveText([
      portfolio.profile.displayName,
      portfolio.profile.location,
      draft.lead,
      ...draft.origin.paragraphs,
      ...draft.current.paragraphs,
      draft.lab.intro,
      ...draft.lab.examples.map(({ text }) => text),
      draft.closing.text,
    ])
    const portrait = article.locator('img')
    await expect(portrait).toHaveAttribute('src', portfolio.profile.avatarPath)
    await expect(portrait).toHaveAttribute('alt', '')
    for (const dimension of ['width', 'height']) {
      await expect(portrait).toHaveAttribute(dimension, '160')
    }
    await expect
      .poll(() =>
        portrait.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBe(160)
    await expect(article.getByRole('link')).toHaveText(
      review.articleLinks.map(({ label }) => label),
    )
    for (const { label, href } of review.articleLinks) {
      await expect(
        article.getByRole('link', { name: label, exact: true }),
      ).toHaveAttribute('href', href)
    }

    const project = review.articleLinks[3]!
    await article.getByRole('link', { name: project.label }).click()
    await expect(page).toHaveURL(project.href)
    await page.goBack()
    await expect(heading(page)).toHaveText(review.h1)
    expect((await page.goto(review.path))?.status()).toBe(200)
    await article.getByRole('link', { name: 'Back to homepage' }).click()
    await expect(page).toHaveURL('/#about')
    await expect(page.locator('#about-heading')).toBeInViewport()

    if (await menu(page).isVisible()) {
      await menu(page).click()
      await expect(primary(page)).toBeVisible()
      await menu(page).click()
      await expect(primary(page)).toBeHidden()
    }
    await page.goto('/experience/')
    if (await menu(page).isVisible()) await menu(page).click()
    await expect(aboutNav(page)).toHaveAttribute(
      'href',
      review.header.elsewhere,
    )
    await aboutNav(page).click()
    await expect(aboutNav(page)).toHaveAttribute('aria-current', 'page')
    if (await menu(page).isVisible()) await expect(primary(page)).toBeHidden()
  })
})

test('preserves deep links, keyboard order, destination focus and browser history', async ({
  page,
}) => {
  for (const path of review.home.keep) {
    await page.goto(path)
    await expect(quickAccess(page)).toBeVisible()
    await expect(
      page.locator(new URL(path, review.canonical).hash),
    ).toBeInViewport()
    await expect(aboutNav(page)).toHaveAttribute('aria-current', 'location')
  }
  await page.goto('/experience/')
  await expect(quickAccess(page)).toBeVisible()
  if (await menu(page).isVisible()) {
    await menu(page).click()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toBeFocused()
    await menu(page).press('Enter')
  }
  await primary(page).getByRole('link', { name: 'Education' }).focus()
  await page.keyboard.press('Tab')
  await expect(aboutNav(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(heading(page)).toBeFocused()
  await expect(aboutNav(page)).toHaveAttribute('aria-current', 'page')
  if (await menu(page).isVisible()) await expect(primary(page)).toBeHidden()

  await page.getByRole('link', { name: 'Back to homepage' }).press('Enter')
  await expect(page).toHaveURL('/#about')
  await expect(page.locator('#about')).toBeFocused()
  await expect(page.locator('#about-heading')).toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(story(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(heading(page)).toBeFocused()
  await page.goBack()
  await expect(page).toHaveURL('/#about')
  await expect(page.locator('#about-heading')).toBeInViewport()
  await page.goForward()
  await expect(page).toHaveURL(review.path)
  expect((await page.reload())?.status()).toBe(200)
  await expect(aboutNav(page)).toHaveAttribute('aria-current', 'page')
})

test('preserves modified and middle-click navigation', async ({
  page,
  context,
  isMobile,
}) => {
  await page.goto('/#about')
  await expect(quickAccess(page)).toBeVisible()
  if (isMobile) {
    await page.goto('/education/')
    await menu(page).click()
    const canceled = await aboutNav(page).evaluate((anchor) =>
      [0, 1].map((button) => {
        const event = new MouseEvent('click', {
          button,
          ctrlKey: button === 0,
          bubbles: true,
          cancelable: true,
        })
        anchor.dispatchEvent(event)
        return event.defaultPrevented
      }),
    )
    expect(canceled).toEqual([false, false])
    await expect(primary(page)).toBeVisible()
    await expect(page).toHaveURL('/education/')
    return
  }
  const activations: Parameters<Locator['click']>[0][] = [
    { modifiers: ['ControlOrMeta'] },
    { button: 'middle' },
  ]
  for (const options of activations) {
    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      story(page).click(options),
    ])
    await expect(opened).toHaveURL(review.path)
    await expect(page).toHaveURL('/#about')
    await opened.close()
  }
})

test('keeps focus and contact controls usable at 320 pixels with forced colors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await page.goto(review.path)
  await expect(quickAccess(page)).toBeVisible()
  await expect(
    page.getByText(portfolio.profile.displayName, { exact: true }).first(),
  ).toBeInViewport()
  const article = page.getByRole('main').getByRole('article')
  const links = await article.getByRole('link').all()
  await links[0]!.focus()
  for (const [index, link] of links.entries()) {
    if (index) await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await expect(link).toHaveCSS('outline-style', 'solid')
    await expect(link).toBeInViewport()
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  )
})

test('discovers the story in Quick Access and with either terminal command', async ({
  page,
}) => {
  await page.goto('/education/')
  await quickAccess(page).click()
  const dialog = page.getByRole('dialog')
  const search = dialog.getByRole('combobox')
  await expect(search).toBeFocused()
  for (const { query, label, href } of review.palette) {
    await search.fill(query)
    await expect(dialog.getByRole('option')).toHaveCount(1)
    await expect(
      dialog.getByRole('option', { name: label, exact: true }),
    ).toHaveAttribute('href', href)
    await expect(dialog.getByRole('status')).toHaveText('1 result')
  }
  await search.fill('my story')
  await search.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(heading(page)).toHaveText(review.h1)
  await expect(heading(page)).toBeFocused()

  const trigger = page
    .getByRole('banner')
    .getByRole('button', { name: 'Open terminal' })
  await trigger.click()
  const command = dialog.getByRole('textbox')
  for (const input of ['help', ...review.terminal.commands]) {
    await command.fill(input)
    await command.press('Enter')
  }
  await expect(dialog.getByText(/whoami \(about\)/)).toBeAttached()
  await expect(dialog.getByRole('status')).toContainText(review.terminal.label)
  const links = dialog.getByRole('link', { name: review.terminal.label })
  await expect(links).toHaveCount(2)
  for (const link of await links.all())
    await expect(link).toHaveAttribute('href', review.terminal.href)
  await command.press('ArrowUp')
  await expect(command).toHaveValue('about')
  await command.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await command.fill('about')
  await command.press('Enter')
  await links.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(heading(page)).toBeFocused()
})

test('pairs the essay with its evidence and keeps metadata correct through navigation and errors', async ({
  page,
}) => {
  await page.goto('/')
  await expect(quickAccess(page)).toBeVisible()
  const canonical = page.locator('link[rel="canonical"]')
  const structured = page.locator('script[type="application/ld+json"]')
  const description = page.locator('meta[name="description"]')
  async function expectStructuredType(type: string) {
    await expect
      .poll(() => structured.textContent())
      .toContain(`"@type":"${type}"`)
  }
  await expectStructuredType('Person')
  const homeDescription = await description.getAttribute('content')
  await story(page).click()

  async function expectAboutMetadata() {
    await expect(page).toHaveTitle(review.title)
    await expect(description).toHaveAttribute('content', draft.description)
    await expect(canonical).toHaveAttribute('href', review.canonical)
    await expect(structured).toHaveCount(0)
  }
  await expectAboutMetadata()
  await page.goBack()
  await expect(description).toHaveAttribute('content', homeDescription!)
  await expectStructuredType('Person')
  await page.goForward()
  await expectAboutMetadata()

  for (const { label, href } of review.articleLinks.slice(1, 5)) {
    await page
      .getByRole('main')
      .getByRole('link', { name: label, exact: true })
      .click()
    await expect(page).toHaveURL(href)
    await expect(canonical).toHaveAttribute(
      'href',
      new URL(href, review.canonical).href,
    )
    await expect(heading(page)).toBeFocused()
    if (href.startsWith('/projects/'))
      await expectStructuredType('SoftwareSourceCode')
    await page.goBack()
    await expectAboutMetadata()
  }
  await page.goto('/projects/multicloud-gitops/')
  await expectStructuredType('Thesis')
  if (await menu(page).isVisible()) await menu(page).click()
  await aboutNav(page).click()
  await expectAboutMetadata()

  const sitemap = await (await page.request.get('/sitemap.xml')).text()
  expect(sitemap.match(/<loc>/g)).toHaveLength(review.expectedPageCount)
  expect(sitemap.split(`<loc>${review.canonical}</loc>`)).toHaveLength(2)
  for (const path of review.negativePaths) {
    expect((await page.goto(path))?.status()).toBe(404)
    await expect(page).toHaveTitle('Page not found')
    await expect(canonical).toHaveCount(0)
    await expect(structured).toHaveCount(0)
    await expect(
      page.locator('#primary-navigation [aria-current="page"]'),
    ).toHaveCount(0)
  }
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  await expect(page).toHaveURL('/')
  await expectStructuredType('Person')
  await expect(canonical).toHaveAttribute(
    'href',
    portfolio.profile.links.portfolio,
  )
})
