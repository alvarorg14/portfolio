import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'
import { artifactDirectory, distributionFiles } from './distribution.ts'
import { loadContent } from './content.ts'
import { aboutPath, certificationCatalogPath } from '../shared/content/paths.ts'
import { output, serveOutput } from './static-server.ts'

const command = promisify(execFile)
const baseline = process.argv[2] === '--baseline' ? process.argv[3] : undefined
if (process.argv.length > 2 && !baseline)
  throw new Error('Use --baseline <Phase 1D public directory>.')
const directory = baseline ?? output
const reports = join(
  artifactDirectory,
  baseline ? 'performance-phase-1d' : 'performance',
)
await mkdir(reports, { recursive: true })
const server = await serveOutput({ directory, provisional: Boolean(baseline) })
const profiles = await mkdtemp(join(artifactDirectory, 'lighthouse-profiles-'))
const categories = [
  'performance',
  'accessibility',
  'seo',
  'best-practices',
] as const
const content = loadContent()
const routes = [
  '/',
  '/projects/local-pvc-exporter/',
  ...(baseline
    ? []
    : [
        aboutPath,
        certificationCatalogPath,
        ...content.certificationDetails.slice(0, 1).map(({ path }) => path),
        ...content.roleDetails.slice(0, 1).map(({ path }) => path),
        ...content.degreeDetails.slice(0, 1).map(({ path }) => path),
      ]),
]
const budgets = {
  performance: 90,
  accessibility: 95,
  seo: 95,
  'best-practices': 95,
}

type Audit = {
  lighthouseVersion: string
  environment: { hostUserAgent: string }
  runtimeError?: { message: string }
  categories: Record<(typeof categories)[number], { score: number }>
  audits: Record<string, { numericValue: number }>
}

try {
  const head = await fetch(server.origin + '/', {
    method: 'HEAD',
    headers: { 'accept-encoding': 'gzip' },
  })
  assert.equal(head.headers.get('content-encoding'), 'gzip')
  const browser = await chromium.launch()
  let transfers: {
    requests: {
      path: string
      type: string
      encoding: string
      encoded: number
      transfer: number
      gzipEstimate: number
    }[]
    reportedJs: number
    reportedTransfer: number
    gzipEstimate: number
    gzipJsEstimate: number
    deferredChunks: string[]
  }
  let browserVersion: string
  try {
    browserVersion = browser.version()
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    })
    const requests = new Set<string>()
    const encodings = new Map<string, string>()
    const failures: string[] = []
    page.on('request', (request) => requests.add(request.url()))
    page.on('response', (response) => {
      encodings.set(
        response.url(),
        response.headers()['content-encoding'] ?? 'identity',
      )
      if (!response.ok()) failures.push(response.url())
    })
    await page.goto(server.origin + '/', { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    // Wait a fixed interval after network idle to capture initial idle prefetches.
    await new Promise((resolve) => setTimeout(resolve, 750))
    assert.deepEqual(failures, [], 'Initial resources failed.')
    assert(
      [...requests].every((url) => new URL(url).origin === server.origin),
      'Unexpected remote homepage request.',
    )
    const timings = await page.evaluate(() =>
      [
        performance.getEntriesByType('navigation')[0]!,
        ...performance.getEntriesByType('resource'),
      ].map((entry) => {
        const resource = entry as PerformanceResourceTiming
        return {
          url: resource.name,
          encoded: resource.encodedBodySize,
          transfer: resource.transferSize,
        }
      }),
    )
    const planned = await Promise.all(
      timings
        .filter(({ url }) => url.startsWith(server.origin))
        .map(async ({ url, encoded, transfer }) => {
          const path = new URL(url).pathname
          const type = path.endsWith('.js') ? 'script' : 'asset'
          const data = await readFile(
            join(directory, path === '/' ? 'index.html' : path.slice(1)),
          )
          const encoding = encodings.get(url) ?? 'identity'
          if (type === 'script') assert.equal(encoding, 'gzip', path)
          assert(encoded > 0, `Expected a cold body transfer for ${path}`)
          return {
            path,
            type,
            encoding,
            encoded,
            transfer,
            gzipEstimate:
              encoding === 'gzip' ? gzipSync(data).length : data.length,
          }
        }),
    )
    const deferredChunks = new Set<string>()
    const aboutMarker = content.about.origin.paragraphs[0]!.slice(0, 42)
    if (!baseline) {
      for (const filename of ['index.html', '_payload.json']) {
        const source = await readFile(join(directory, filename), 'utf8')
        assert(
          !source.includes(aboutMarker),
          `About prose leaked into ${filename}.`,
        )
      }
    }
    const markers = [
      'terminal-command',
      ...content.details.map(({ article }) => {
        // Current summaries may reuse case-study introductions.
        const section = baseline
          ? article.sections.overview
          : article.sections.decision
        return section[0]![0]!.text.slice(0, 42)
      }),
      ...(baseline
        ? []
        : [
            aboutMarker,
            ...content.roleDetails.map(({ example }) =>
              example.paragraphs[0]!.slice(0, 42),
            ),
            ...content.degreeDetails.map(({ capstone }) =>
              capstone.paragraphs[0]!.slice(0, 42),
            ),
            ...content.certificationDetails.flatMap(
              ({ application, preparation, topics }) => {
                const detail = application ?? preparation ?? topics?.[0]
                return detail ? [detail.slice(0, 42)] : []
              },
            ),
          ]),
    ]
    const unmatched = new Set(markers)
    for (const path of (await distributionFiles(directory)).filter(
      (path) => path.startsWith('_nuxt/') && path.endsWith('.js'),
    )) {
      const code = await readFile(join(directory, path), 'utf8')
      for (const marker of markers) {
        if (code.includes(marker)) {
          deferredChunks.add('/' + path)
          unmatched.delete(marker)
        }
      }
    }
    assert.deepEqual(
      [...unmatched],
      [],
      'Failed to identify a lazy terminal or detail chunk.',
    )
    for (const request of planned)
      assert(
        !deferredChunks.has(request.path),
        `Initial homepage requested deferred chunk ${request.path}`,
      )
    const totals = (
      items: typeof planned,
      key: 'encoded' | 'transfer' | 'gzipEstimate',
    ) => items.reduce((sum, item) => sum + item[key], 0)
    const scripts = planned.filter(({ type }) => type === 'script')
    transfers = {
      requests: planned,
      reportedJs: totals(scripts, 'encoded'),
      reportedTransfer: totals(planned, 'transfer'),
      gzipEstimate: totals(planned, 'gzipEstimate'),
      gzipJsEstimate: totals(scripts, 'gzipEstimate'),
      deferredChunks: [...deferredChunks].sort(),
    }
  } finally {
    await browser.close()
  }

  const medians = []
  const misses: string[] = []
  let lighthouseVersion = ''
  for (const url of routes) {
    const scores: {
      categories: Record<(typeof categories)[number], number>
      lcpMs: number
      tbtMs: number
      cls: number
    }[] = []
    const group = url === '/' ? 'home' : url.slice(1, -1).replaceAll('/', '-')
    for (let run = 1; run <= 3; run++) {
      const filename = join(reports, `${group}-${run}`)
      const profile = await mkdtemp(join(profiles, 'audit-'))
      const chrome = await chromium.launchPersistentContext(profile, {
        executablePath: chromium.executablePath(),
        args: ['--remote-debugging-port=0'],
      })
      try {
        const [port] = (
          await readFile(join(profile, 'DevToolsActivePort'), 'utf8')
        ).split('\n')
        assert(
          port && /^\d+$/.test(port),
          'Chromium did not expose a loopback debugging port.',
        )
        await command(
          'lighthouse',
          [
            server.origin + url,
            '--quiet',
            '--output=json',
            '--output=html',
            `--output-path=${filename}`,
            `--only-categories=${categories.join(',')}`,
            '--throttling-method=simulate',
            `--port=${port}`,
          ],
          { timeout: 90_000 },
        )
      } finally {
        await chrome.close()
        await rm(profile, { recursive: true, force: true })
      }
      const audit = JSON.parse(
        await readFile(filename + '.report.json', 'utf8'),
      ) as Audit
      assert(!audit.runtimeError, audit.runtimeError?.message)
      lighthouseVersion = audit.lighthouseVersion
      scores.push({
        categories: Object.fromEntries(
          categories.map((name) => [
            name,
            Math.round(audit.categories[name].score * 100),
          ]),
        ) as Record<(typeof categories)[number], number>,
        lcpMs: audit.audits['largest-contentful-paint']!.numericValue,
        tbtMs: audit.audits['total-blocking-time']!.numericValue,
        cls: audit.audits['cumulative-layout-shift']!.numericValue,
      })
    }
    const median = (values: number[]) =>
      values.sort((first, second) => first - second)[1]!
    const categoriesMedian = Object.fromEntries(
      categories.map((name) => [
        name,
        median(scores.map((score) => score.categories[name])),
      ]),
    ) as Record<(typeof categories)[number], number>
    medians.push({
      url,
      categories: categoriesMedian,
      lcpMs: median(scores.map(({ lcpMs }) => lcpMs)),
      tbtMs: median(scores.map(({ tbtMs }) => tbtMs)),
      cls: median(scores.map(({ cls }) => cls)),
    })
    for (const name of categories) {
      if (categoriesMedian[name] < budgets[name])
        misses.push(
          `${url} ${name} ${categoriesMedian[name]} < ${budgets[name]}`,
        )
    }
  }
  const summary = {
    node: process.version,
    browser: browserVersion,
    lighthouse: lighthouseVersion,
    settings:
      'Lighthouse default mobile simulated throttling, three serial cold runs per route. Home transfer uses Chromium Resource Timing after network idle plus 750 ms. Gzip uses Node zlib with default settings.',
    medians,
    transfers,
  }
  await writeFile(
    join(reports, 'summary.json'),
    JSON.stringify(summary, null, 2) + '\n',
  )
  const kib = (bytes: number) => (bytes / 1024).toFixed(1)
  const details = [
    `Lighthouse ${lighthouseVersion} · Chromium ${browserVersion} · Node ${process.version}`,
    '',
    '| Route | Performance | Accessibility | SEO | Best practices | LCP (ms) | TBT (ms) | CLS |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...medians.map(
      ({ url, categories: score, lcpMs, tbtMs, cls }) =>
        `| ${url} | ${categories.map((name) => score[name]).join(' | ')} | ${Math.round(lcpMs)} | ${Math.round(tbtMs)} | ${cls.toFixed(3)} |`,
    ),
    '',
    `Homepage ${kib(transfers.reportedJs)} KiB gzip JS, ${kib(transfers.reportedTransfer)} KiB measured HTTP transfer, ${kib(transfers.gzipEstimate)} KiB estimated gzip bodies, ${transfers.requests.length} requests.`,
    '',
    ...(baseline
      ? []
      : [
          `Change from Phase 1J (169.1 KiB JS, 295.8 KiB transfer): ${(transfers.reportedJs / 1024 - 169.1).toFixed(1)} KiB JS, ${(transfers.reportedTransfer / 1024 - 295.8).toFixed(1)} KiB transfer.`,
          '',
        ]),
    summary.settings,
  ].join('\n')
  await writeFile(join(reports, 'summary.md'), details + '\n')
  console.log(details)
  if (process.env.GITHUB_STEP_SUMMARY)
    await writeFile(process.env.GITHUB_STEP_SUMMARY, '\n' + details + '\n', {
      flag: 'a',
    })
  if (!baseline) {
    assert(
      transfers.reportedJs <= 200 * 1024,
      'Initial homepage JS exceeds 200 KiB compressed.',
    )
    assert(
      transfers.reportedTransfer <= 750 * 1024,
      'Initial homepage transfer exceeds 750 KiB.',
    )
    assert.deepEqual(misses, [], 'Lighthouse median budgets missed.')
  }
} finally {
  await server.close()
  await rm(profiles, { recursive: true, force: true })
}
