import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { loadContent } from './content.ts'
import { output, serveOutput } from './static-server.ts'

const { routes, identity, details, resume } = loadContent()

const htmlFiles = (await readdir(output, { recursive: true })).filter(
  (file) => file.endsWith('.html') && !['200.html', '404.html'].includes(file),
)
assert.deepEqual(
  htmlFiles.sort(),
  routes.map((path) => path.slice(1) + 'index.html').sort(),
)

const filename = join(output, 'resume.pdf')
const pdf = await readFile(filename)
assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')

function poppler(command: string, ...args: string[]) {
  try {
    return execFileSync(command, args, { encoding: 'utf8' })
  } catch (error) {
    throw new Error(
      `${command} failed. Install Poppler (poppler-utils on Ubuntu) before running verify:dist.`,
      { cause: error },
    )
  }
}

const meta = poppler('pdfinfo', filename)
const pageCount = Number(/^Pages:\s+(\d+)$/m.exec(meta)?.[1])
assert.equal(pageCount, 1, 'The résumé must fit on one page.')
const dimensions = poppler(
  'pdfinfo',
  '-f',
  '1',
  '-l',
  String(pageCount),
  filename,
)
const sizes = [
  ...dimensions.matchAll(/^Page(?:\s+\d+)? size:\s+([\d.]+) x ([\d.]+) pts/gm),
]
assert.equal(sizes.length, pageCount)
for (const [, width, height] of sizes) {
  assert(
    Math.abs(Number(width) - 595.28) < 2 &&
      Math.abs(Number(height) - 841.89) < 2,
    'Expected A4 portrait.',
  )
}

const text = poppler('pdftotext', filename, '-').replaceAll(/\s+/gu, ' ').trim()
for (const term of [
  identity.displayName,
  resume.profile.location,
  ...resume.experience.flatMap(({ title, employer }) => [title, employer]),
  ...resume.education.flatMap(({ title, issuer }) => [title, issuer]),
  ...resume.certifications.map(({ title }) => title),
  ...resume.contributions.map(({ title }) => title),
]) {
  assert(text.includes(term), `Missing PDF text: ${term}`)
}
assert.equal(
  text.split(identity.displayName).length - 1,
  1,
  'Duplicate résumé title.',
)
for (const project of resume.projects) {
  const count = resume.education.filter(({ relatedProjects }) =>
    relatedProjects.some(({ slug }) => slug === project.slug),
  ).length
  assert.equal(
    text.split(project.title).length - 1,
    1 + count,
    `Duplicate text for ${project.title}.`,
  )
}
const annotations = poppler('pdfinfo', '-url', filename)
const urls = new Set(annotations.match(/https:\/\/[^\s]+/g) ?? [])
const expectedPdfLinks = [
  ...Object.values(resume.profile.links),
  ...resume.projects.map(({ path }) => new URL(path, identity.siteUrl).href),
  ...resume.education.flatMap(({ relatedProjects }) =>
    relatedProjects.map(({ path }) => new URL(path, identity.siteUrl).href),
  ),
  ...resume.contributions.map(({ pullRequestUrl }) => pullRequestUrl),
]
assert.deepEqual(
  urls,
  new Set(expectedPdfLinks),
  'Unexpected or missing PDF link.',
)
const privateText =
  /localhost|127\.0\.0\.1|file:\/\/|\/(?:home|tmp)\/[\w.-]+\/|[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i
assert(
  !privateText.test(`${meta}\n${text}\n${annotations}`),
  'Found private or local data in the PDF.',
)

const server = await serveOutput()
try {
  const response = await fetch(`${server.origin}/resume.pdf`, {
    method: 'HEAD',
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/pdf')
  for (const missing of ['/projects/nonexistent/', '/_nuxt/missing.js']) {
    assert.equal((await fetch(server.origin + missing)).status, 404)
  }

  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ javaScriptEnabled: false })
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === server.origin
        ? route.continue()
        : route.abort(),
    )
    const documents = new Map<string, Set<string>>()
    const targets = new Set<string>()
    const titles = new Set<string>()
    for (const path of routes) {
      const response = await page.goto(server.origin + path)
      assert.equal(response?.status(), 200, path)
      const raw = await response!.text()
      assert.equal(raw.match(/<h1(?:\s|>)/g)?.length, 1, path)
      assert(!privateText.test(raw), `Found private or local data in ${path}`)
      const expected = details.find((project) => project.path === path)?.title
      assert(
        raw.includes(expected ?? identity.displayName),
        `Missing expected content in ${path}`,
      )
      const title = await page.title()
      assert(
        title.includes(identity.displayName) && !titles.has(title),
        `Missing or duplicate title in ${path}`,
      )
      titles.add(title)
      assert.equal(
        await page.locator('link[rel=canonical]').getAttribute('href'),
        new URL(path, identity.siteUrl).href,
      )
      assert(
        (
          await page.locator('meta[name=description]').getAttribute('content')
        )?.trim(),
      )
      const doc = await page.evaluate(() => ({
        ids: [...document.querySelectorAll('[id]')].map(({ id }) => id),
        assets: [
          ...document.querySelectorAll(
            'a[href], img[src], script[src], link[href]:not([rel=canonical])',
          ),
        ].map(
          (element) =>
            element.getAttribute('href') ?? element.getAttribute('src') ?? '',
        ),
      }))
      assert.equal(
        new Set(doc.ids).size,
        doc.ids.length,
        `Duplicate IDs in ${path}`,
      )
      documents.set(path, new Set(doc.ids))

      for (const asset of doc.assets) {
        const site = new URL(identity.siteUrl)
        if (asset.startsWith(site.href)) {
          targets.add(
            new URL(asset.slice(site.origin.length), server.origin).href,
          )
        } else if (asset.startsWith('/') || asset.startsWith('#')) {
          const target = new URL(asset, server.origin + path)
          assert.equal(target.origin, server.origin, asset)
          targets.add(target.href)
        }
      }
    }
    for (const target of targets) {
      const { pathname, hash } = new URL(target)
      if (hash)
        assert(
          documents.get(pathname)?.has(decodeURIComponent(hash.slice(1))),
          `Broken fragment: ${target}`,
        )
      else
        assert.equal(
          (await fetch(target, { method: 'HEAD' })).status,
          200,
          target,
        )
    }

    const publicFiles = await readdir(output, { recursive: true })
    assert(
      !publicFiles.some((file) =>
        /(?:\.md|\.map|\.tmp|(?:^|\/)portfolio\.json)$/.test(file),
      ),
    )
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

console.log(
  `Verified ${routes.length} static pages and a ${pageCount}-page A4 résumé PDF.`,
)
