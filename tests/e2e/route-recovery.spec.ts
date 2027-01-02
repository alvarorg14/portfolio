import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { loadContent } from '../../scripts/content.ts'
import { distributionFiles } from '../../scripts/distribution.ts'
import { output } from '../../scripts/static-server.ts'

async function navigateClient(page: Page, destination: string) {
  await page.evaluate(async (destination) => {
    const root = document.querySelector('#__nuxt') as HTMLElement & {
      __vue_app__: {
        config: {
          globalProperties: {
            $router: { push: (path: string) => Promise<unknown> }
          }
        }
      }
    }
    try {
      await root.__vue_app__.config.globalProperties.$router.push(destination)
    } catch (error) {
      // Nuxt displays fatal middleware errors and also rejects the router promise.
      if ((error as { statusCode?: number }).statusCode !== 404) throw error
    }
  }, destination)
}

test('replaces client metadata with the branded missing state and recovers on refresh', async ({
  page,
}) => {
  for (const missing of [
    '/projects/nonexistent/',
    '/certifications/cka/',
    '/certifications/CKAD/',
    '/experience/constructor/',
    '/experience/devops-masters/',
    '/education/unicaja-platform-ai/',
    '/education/mowercare/',
    '/other/missing/',
  ]) {
    await page.goto('/projects/local-pvc-exporter/')
    await expect(
      page.getByRole('button', { name: 'Quick access' }),
    ).toBeVisible()
    await navigateClient(page, missing)
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeFocused()
    await expect(page.locator('meta[name=robots]')).toHaveAttribute(
      'content',
      'noindex',
    )
    await expect(page.locator('link[rel=canonical]')).toHaveCount(0)
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(0)
    await expect(page).toHaveURL(missing)
    expect((await page.reload())?.status()).toBe(404)
    await page.getByRole('link', { name: 'View projects' }).click()
    await expect(page).toHaveURL('/projects/')
  }
})

test('recovers when a known certification detail chunk is unavailable', async ({
  page,
}) => {
  const [detail] = loadContent().certificationDetails
  const url = await routeChunk(detail!.preparation!.slice(0, 40))
  let blocked = 0
  await page.route(url, (route) => {
    blocked++
    return route.fulfill({ status: 404 })
  })
  await page.goto('/certifications/')
  await page.getByRole('link', { name: 'View details for CKAD' }).click()
  await expect(
    page.getByRole('heading', { name: 'Page temporarily unavailable' }),
  ).toBeVisible()
  const retry = page.getByRole('link', { name: 'Reload page' })
  await expect(retry).toHaveAttribute('href', detail!.path)
  expect(blocked).toBeGreaterThan(0)
  await page.unroute(url)
  await retry.click()
  await expect(
    page.getByRole('heading', { level: 1, name: detail!.title }),
  ).toBeVisible()
})

const { roleDetails, degreeDetails } = loadContent()
for (const [index, detail, marker] of [
  [
    '/experience/',
    roleDetails[0]!,
    roleDetails[0]!.example.paragraphs[0]!.slice(0, 40),
  ],
  [
    '/education/',
    degreeDetails[0]!,
    degreeDetails[0]!.capstone.paragraphs[0]!.slice(0, 40),
  ],
] as const) {
  test(`recovers a stale background detail from ${index}`, async ({ page }) => {
    const url = await routeChunk(marker)
    let blocked = 0
    await page.route(url, (asset) => {
      blocked++
      return asset.fulfill({ status: 404 })
    })
    await page.goto(index)
    await page.getByRole('link', { name: detail.title, exact: true }).click()
    await expect(
      page.getByRole('heading', { name: 'Page temporarily unavailable' }),
    ).toBeFocused()
    const reload = page.getByRole('link', { name: 'Reload page' })
    await expect(reload).toHaveAttribute('href', detail.path)
    expect(blocked).toBeGreaterThan(0)
    await page.unroute(url)
    await reload.click()
    await expect(
      page.getByRole('heading', { level: 1, name: detail.title }),
    ).toBeVisible()
  })
}

test('old tabs offer an explicit reload after a missing case-study chunk', async ({
  page,
}) => {
  const target = loadContent().details.find(
    ({ slug }) => slug === 'local-pvc-exporter',
  )!
  const marker = target.article.sections.overview[0]![0]!.text.slice(0, 42)
  const url = await routeChunk(marker)
  let blocked = 0
  await page.route(url, (route) => {
    blocked++
    return route.fulfill({ status: 404 })
  })
  await page.goto('/')
  await page
    .getByRole('link', { name: 'Local PVC Exporter', exact: true })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Read case study' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Page temporarily unavailable' }),
  ).toBeFocused()
  await expect(page.locator('html')).not.toHaveClass(/portfolio-modal-open/)
  const retry = page.getByRole('link', { name: 'Reload page' })
  await expect(retry).toHaveAttribute('href', target.path)
  expect(blocked).toBe(1)
  await page.unroute(url)
  await retry.click()
  await expect(page).toHaveURL(target.path)
  await expect(
    page.getByRole('heading', { name: target.title, exact: true }),
  ).toBeVisible()
})

test('offers a direct recovery when a lazy route module has expired', async ({
  page,
}) => {
  const target = '/projects/local-pvc-exporter/'
  const route = await routeChunk('project-next')
  let blocked = 0
  await page.route(route, (asset) => {
    blocked++
    return asset.fulfill({ status: 404 })
  })
  await page.goto('/projects/')
  await page
    .getByRole('link', { name: 'Local PVC Exporter', exact: true })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Page temporarily unavailable' }),
  ).toBeVisible()
  expect(blocked).toBeGreaterThan(0)
  await page.unroute(route)
  const reload = page.getByRole('link', { name: 'Reload page' })
  await expect(reload).toHaveAttribute('href', target)
  await reload.click()
  await expect(
    page.getByRole('heading', { name: 'Local PVC Exporter', exact: true }),
  ).toBeVisible()
})

async function routeChunk(marker: string) {
  const paths = (await distributionFiles(output)).filter(
    (path) => path.startsWith('_nuxt/') && path.endsWith('.js'),
  )
  for (const path of paths) {
    if ((await readFile(join(output, path), 'utf8')).includes(marker))
      return '**/' + path
  }
  throw new Error(`The build did not contain a chunk with ${marker}.`)
}
