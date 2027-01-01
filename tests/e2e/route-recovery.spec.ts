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
  for (const missing of ['/projects/nonexistent/', '/other/missing/']) {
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

test('old tabs offer an explicit reload after a missing case-study chunk', async ({
  page,
}) => {
  const target = loadContent().details.find(
    ({ slug }) => slug === 'local-pvc-exporter',
  )!
  const marker = target.article.sections.overview[0]![0]!.text.slice(0, 42)
  let chunk: string | undefined
  for (const path of (await distributionFiles(output)).filter(
    (path) => path.startsWith('_nuxt/') && path.endsWith('.js'),
  )) {
    if ((await readFile(join(output, path), 'utf8')).includes(marker)) {
      chunk = path
      break
    }
  }
  expect(chunk).toBeDefined()
  const url = '**/' + chunk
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

test('offers a direct recovery when a lazy route stylesheet has expired', async ({
  page,
}) => {
  const target = '/projects/local-pvc-exporter/'
  const stylesheet = (await distributionFiles(output)).find((path) =>
    /^_nuxt\/_slug_\.[\w-]+\.css$/.test(path),
  )
  expect(stylesheet).toBeDefined()
  const route = '**/' + stylesheet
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
