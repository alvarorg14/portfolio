import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import { loadContent } from './content.ts'
import { output, serveOutput } from './static-server.ts'
import {
  artifactDirectory,
  distributionFiles,
  fileManifest,
  manifestPath,
} from './distribution.ts'
import {
  fingerprinted,
  immutableCache,
  securityHeaders,
  stableCache,
} from './headers.ts'
import { verifyPageMetadata } from './verify-metadata.ts'
import {
  aboutPath,
  educationCatalogPath,
  experienceCatalogPath,
} from '../shared/content/paths.ts'
import { verifyStaticOutput } from './verify-static-output.ts'

const { values } = parseArgs({ options: { preview: { type: 'boolean' } } })
const preview = values.preview ?? false
const content = loadContent()
const {
  routes,
  identity,
  details,
  certificationDetails,
  roleDetails,
  degreeDetails,
  resume,
  about,
} = content
const backgroundRoutes = [
  experienceCatalogPath,
  educationCatalogPath,
  ...roleDetails.map(({ path }) => path),
  ...degreeDetails.map(({ path }) => path),
]
const expectedText = new Map<string, readonly string[]>([
  [
    aboutPath,
    [
      'About me',
      about.profile.displayName,
      about.profile.location,
      about.lead,
      about.origin.heading,
      ...about.origin.paragraphs,
      about.current.heading,
      ...about.current.paragraphs,
      about.lab.heading,
      about.lab.intro,
      ...about.lab.examples.flatMap(({ question, text }) => [question, text]),
      about.closing.heading,
      about.closing.text,
    ],
  ],
  [
    experienceCatalogPath,
    [
      'Professional experience',
      content.experience.intro,
      ...roleDetails.map(({ title }) => title),
    ],
  ],
  [
    educationCatalogPath,
    [
      'Education',
      content.education.intro,
      ...degreeDetails.map(({ title }) => title),
    ],
  ],
  ...details.map(({ path, title }) => [path, [title]] as const),
  ...certificationDetails.map(({ path, title }) => [path, [title]] as const),
  ...roleDetails.map(
    ({ path, title, overview, work, example }) =>
      [
        path,
        [title, overview, ...work, example.heading, ...example.paragraphs],
      ] as const,
  ),
  ...degreeDetails.map(
    ({ path, title, overview, focusAreas, capstone, takeaway }) =>
      [
        path,
        [
          title,
          overview,
          ...focusAreas,
          capstone.heading,
          ...capstone.paragraphs,
          takeaway,
        ],
      ] as const,
  ),
])
const paths = await verifyStaticOutput(output, content, preview)
const retiredContent =
  /litellm-websockets|BerriAI\/litellm\/(?:pull\/59927|commit\/d4d92ad7af55462eb8246691c291294f1258967f)|real-time speech over WebSockets more resilient|I build Kubernetes platforms|building Kubernetes platforms, automating software delivery|Portfolio Cloudflare deployment smoke test/i
assert(!paths.includes('deployment-smoke.txt'), 'Retired smoke marker')
const expectedHtml = [
  ...routes.map((path) => path.slice(1) + 'index.html'),
  '404.html',
].sort()
assert.equal(
  await fileManifest(output, paths),
  await readFile(manifestPath, 'utf8'),
)
const generated = new Set([
  ...expectedHtml,
  ...routes.map((route) => route.slice(1) + '_payload.json'),
  '_headers',
  'robots.txt',
  'sitemap.xml',
  'resume.pdf',
  'favicon.png',
  'images/social.png',
])
const publicPaths = await distributionFiles(
  new URL('../public/', import.meta.url).pathname,
)
for (const path of publicPaths) generated.add(path)
for (const path of paths) {
  assert(
    generated.has(path) ||
      fingerprinted(path) ||
      /^_nuxt\/builds\/(?:latest|meta\/[a-f0-9-]{36})\.json$/.test(path),
    `Unexpected public file: ${path}`,
  )
  assert(!/\.(?:map|tmp|md)$|github\.snapshot\.json/.test(path))
  if (/\.(?:json|css|js|html|xml|txt|svg)$/.test(path)) {
    const value = await readFile(join(output, path), 'utf8')
    assert(!retiredContent.test(value), `Retired content: ${path}`)
    assert(
      !/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bfile:\/\/\/|(?:\/home\/|\/tmp\/)alvarorg\b|workers\.dev\//.test(
        value,
      ),
      `Private data or preview URL: ${path}`,
    )
  }
}
for (const path of generated)
  assert(paths.includes(path), `Missing public file: ${path}`)

const filename = join(output, 'resume.pdf')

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
  `${resume.introduction} ${resume.currentRoleIntro} ${resume.currentEmployer}.`,
  resume.contributions.length
    ? 'Open source & selected projects'
    : 'Selected projects',
  ...resume.skills.flatMap(({ label, technologies }) => [
    label,
    technologies.join(', '),
  ]),
  ...resume.experience.flatMap(({ title, employer }) => [title, employer]),
  ...resume.education.flatMap(({ title, issuer }) => [title, issuer]),
  'Education',
  ...(resume.certifications.length ? ['Certifications'] : []),
  ...resume.certifications.flatMap(({ title, issuer }) => [title, issuer]),
  ...resume.contributions.map(({ title }) => title),
]) {
  assert(text.includes(term), `Missing PDF text: ${term}`)
}
assert.equal(
  text.split(identity.displayName).length - 1,
  1,
  'Duplicate résumé title.',
)
assert(
  !/Journey to Kubestronaut|Currently studying|required certifications earned/.test(
    text,
  ),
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
assert(!retiredContent.test(`${text}\n${annotations}`), 'Retired PDF content')
const urls = annotations.match(/https:\/\/[^\s]+/g) ?? []
const expectedPdfLinks = [
  ...Object.values(resume.profile.links),
  ...[...resume.projects, ...resume.experience, ...resume.education].map(
    ({ path }) => new URL(path, identity.siteUrl).href,
  ),
  ...resume.certifications.map(
    ({ path }) => new URL(path, identity.siteUrl).href,
  ),
  ...resume.education.flatMap(({ relatedProjects }) =>
    relatedProjects.map(({ path }) => new URL(path, identity.siteUrl).href),
  ),
  ...resume.contributions.map(({ pullRequestUrl }) => pullRequestUrl),
]
assert.deepEqual(
  urls.toSorted(),
  expectedPdfLinks.toSorted(),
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
  const finalHeaders: Record<string, unknown> = {}
  for (const [path, status, type, cache] of [
    ['/resume.pdf', 200, 'application/pdf', stableCache],
    ['/images/social.png', 200, 'image/png', stableCache],
    ['/robots.txt', 200, 'text/plain; charset=utf-8', stableCache],
    ['/sitemap.xml', 200, 'application/xml; charset=utf-8', stableCache],
    [
      '/projects/local-pvc-exporter/',
      200,
      'text/html; charset=utf-8',
      stableCache,
    ],
    ['/projects/_payload.json', 200, 'application/json', stableCache],
    ['/certifications/', 200, 'text/html; charset=utf-8', stableCache],
    ...backgroundRoutes.flatMap((path) => [
      [path, 200, 'text/html; charset=utf-8', stableCache] as const,
      [`${path}_payload.json`, 200, 'application/json', stableCache] as const,
    ]),
    [aboutPath, 200, 'text/html; charset=utf-8', stableCache],
    [`${aboutPath}_payload.json`, 200, 'application/json', stableCache],
    ...certificationDetails.flatMap(({ path, badgePath, certificatePath }) => [
      [path, 200, 'text/html; charset=utf-8', stableCache] as const,
      [`${path}_payload.json`, 200, 'application/json', stableCache] as const,
      ...(badgePath
        ? [[badgePath, 200, 'image/svg+xml', stableCache] as const]
        : []),
      ...(certificatePath
        ? [[certificatePath, 200, 'application/pdf', stableCache] as const]
        : []),
    ]),
    [
      '/' + paths.find(fingerprinted)!,
      200,
      'text/javascript; charset=utf-8',
      immutableCache,
    ],
    ['/nested/unknown/path/', 404, 'text/html; charset=utf-8', 'no-store'],
    ['/projects/nonexistent/', 404, 'text/html; charset=utf-8', 'no-store'],
    [
      '/certifications/nonexistent/',
      404,
      'text/html; charset=utf-8',
      'no-store',
    ],
    ...[
      '/about/unknown/',
      '/about/unicaja-platform-ai/',
      '/about-me/',
      '/experience/constructor/',
      '/experience/devops-masters/',
      '/education/unicaja-platform-ai/',
      '/education/mowercare/',
    ].map(
      (path) => [path, 404, 'text/html; charset=utf-8', 'no-store'] as const,
    ),
    ['/_nuxt/missing.js', 404, null, 'no-store'],
    ['/images/missing.png', 404, null, 'no-store'],
    ['/deployment-smoke.txt', 404, null, 'no-store'],
    ['/_headers', 404, null, 'no-store'],
  ] as const) {
    const response = await fetch(server.origin + path, { method: 'HEAD' })
    assert.equal(response.status, status, path)
    assert.equal(response.headers.get('content-type'), type, path)
    assert.equal(response.headers.get('cache-control'), cache, path)
    assert.equal(
      response.headers.get('x-robots-tag'),
      preview ? 'noindex, nofollow' : null,
      path,
    )
    assert.equal(await response.text(), '')
    for (const [name, value] of Object.entries(securityHeaders))
      assert.equal(response.headers.get(name), value, path)
    assert.match(
      response.headers.get('content-security-policy') ?? '',
      /frame-ancestors 'none'/,
    )
    assert(
      !/unsafe-inline|unsafe-eval|nonce-/.test(
        response.headers.get('content-security-policy') ?? '',
      ),
    )
    finalHeaders[path] = {
      status,
      headers: Object.fromEntries(response.headers),
    }
  }
  const redirect = await fetch(server.origin + '/projects?q=go', {
    redirect: 'manual',
  })
  assert.equal(redirect.status, 308)
  assert.equal(redirect.headers.get('location'), '/projects/?q=go')
  const missing = await fetch(server.origin + '/nested/unknown/path/')
  const errorHtml = await missing.text()
  assert.match(errorHtml, /<h1[^>]*>Page not found<\/h1>/)
  assert.match(errorHtml, /name="robots" content="noindex"/)
  assert(!/canonical|application\/ld\+json|nested\/unknown/.test(errorHtml))
  const compressed = await fetch(server.origin + '/', {
    headers: { 'accept-encoding': 'gzip' },
  })
  assert.equal(compressed.headers.get('content-encoding'), 'gzip')
  await compressed.arrayBuffer()
  await writeFile(
    join(artifactDirectory, 'headers.json'),
    JSON.stringify(finalHeaders, null, 2) + '\n',
  )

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
    const descriptions = new Set<string>()
    for (const path of routes) {
      const response = await page.goto(server.origin + path)
      assert.equal(response?.status(), 200, path)
      const raw = await response!.text()
      assert.equal(raw.match(/<h1(?:\s|>)/g)?.length, 1, path)
      assert(!privateText.test(raw), `Found private or local data in ${path}`)
      const description = verifyPageMetadata(raw, path, content)
      assert(!descriptions.has(description), `Duplicate description at ${path}`)
      descriptions.add(description)
      const rendered = (await page.locator('main').textContent())!.replace(
        /\s+/gu,
        ' ',
      )
      for (const expected of expectedText.get(path) ?? []) {
        assert(
          rendered.includes(expected),
          `Missing expected content at ${path}: ${expected}`,
        )
      }
      if (!expectedText.has(path))
        assert(raw.includes(identity.displayName), path)
      if (path === aboutPath) {
        assert.deepEqual(
          await page
            .locator('main article a')
            .evaluateAll((anchors) =>
              anchors.map((anchor) => anchor.getAttribute('href')),
            ),
          [
            '/#about',
            experienceCatalogPath,
            about.current.path,
            ...about.lab.examples.map(({ path }) => path),
            about.profile.links.linkedin,
            about.profile.links.github,
            '/resume/',
          ],
        )
      }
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
            'a[href], img[src], script[src], link[href]:not([rel=canonical]), [data-src], source[src]',
          ),
        ].map(
          (element) =>
            element.getAttribute('href') ??
            element.getAttribute('src') ??
            element.getAttribute('data-src') ??
            '',
        ),
      }))
      assert.equal(
        new Set(doc.ids).size,
        doc.ids.length,
        `Duplicate IDs in ${path}`,
      )
      documents.set(path, new Set(doc.ids))

      for (const asset of doc.assets) {
        const target = new URL(asset, new URL(path, identity.siteUrl))
        if (target.origin === new URL(identity.siteUrl).origin) {
          targets.add(
            server.origin + target.pathname + target.search + target.hash,
          )
        }
      }
    }
    for (const path of paths.filter((file) => file.endsWith('.css'))) {
      const css = await readFile(join(output, path), 'utf8')
      for (const [, asset] of css.matchAll(
        /url\(\s*["']?([^)"'\s]+)["']?\s*\)/g,
      )) {
        const target = new URL(asset!, server.origin + '/' + path)
        if (target.origin === server.origin) targets.add(target.href)
        else
          assert.equal(target.protocol, 'data:', `External CSS asset: ${asset}`)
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
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

console.log(
  `Verified ${routes.length} static pages and a ${pageCount}-page A4 résumé PDF.`,
)
