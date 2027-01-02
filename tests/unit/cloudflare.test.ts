import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import config from '../../cloudflare.config.ts'
import { cloudflareTarget } from '../../scripts/build-cloudflare.ts'
import { loadContent, root } from '../../scripts/content.ts'
import { distributionFiles } from '../../scripts/distribution.ts'
import { makeHeaders, parseHeaders } from '../../scripts/headers.ts'
import { verifyStaticOutput } from '../../scripts/verify-static-output.ts'

describe('Workers Builds target', () => {
  it.each([
    ['main', 'production'],
    ['feature/case-study', 'preview'],
    ['automation/github-snapshot', 'preview'],
    ['Main', 'preview'],
  ])('builds %s for %s', (branch, target) => {
    expect(cloudflareTarget(branch)).toBe(target)
  })

  it.each([undefined, '', ' ', 'main ', 'main\n', 'refs/heads/main'])(
    'rejects ambiguous branch context %j',
    (branch) =>
      expect(() => cloudflareTarget(branch)).toThrow('WORKERS_CI_BRANCH'),
  )

  it('uses the same asset-only Worker and only declares the apex for production', () => {
    const preview = config({ isPreview: true, mode: 'production' })
    expect(preview).toEqual({
      worker: {
        name: 'portfolio',
        compatibilityDate: '2026-07-18',
        workersDev: true,
        previewUrls: true,
        assets: {
          htmlHandling: 'auto-trailing-slash',
          notFoundHandling: '404-page',
        },
      },
    })
    expect(config({ isPreview: false, mode: 'production' })).toEqual({
      worker: { ...preview.worker, domains: ['alvarorg.com'] },
    })
  })
})

describe('Cloudflare static output', () => {
  const content = loadContent()
  let directory: string

  async function write(path: string, value: string | Buffer) {
    const file = join(directory, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, value)
  }

  async function writeHeaders(preview: boolean) {
    const headers = await makeHeaders(
      directory,
      await distributionFiles(directory),
      {
        preview,
      },
    )
    await write('_headers', headers)
    return headers
  }

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'portfolio-cloudflare-test-'))
    const html = '<h1>Portfolio</h1><script>window.portfolio = true</script>'
    for (const route of content.routes) {
      await write(route.slice(1) + 'index.html', html)
      await write(route.slice(1) + '_payload.json', '{}')
    }
    await write(
      '404.html',
      '<meta name="robots" content="noindex"><h1>Page not found</h1>',
    )
    await write('_nuxt/main.Abcdefgh.js', 'export {}')
    await write('resume.pdf', '%PDF-1.4')
    for (const { certificatePath } of content.certificationDetails) {
      if (certificatePath)
        await write(
          certificatePath,
          await readFile(join(root, 'public', certificatePath)),
        )
    }
    await write(
      'sitemap.xml',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        content.routes
          .map((route) => `<url><loc>https://alvarorg.com${route}</loc></url>`)
          .join('') +
        '</urlset>',
    )
    await write(
      'robots.txt',
      'User-agent: *\nAllow: /\nSitemap: https://alvarorg.com/sitemap.xml\n',
    )
    for (const [path, width, height] of [
      ['images/social.png', 1200, 630],
      ['favicon.png', 32, 32],
    ] as const) {
      const png = Buffer.alloc(24)
      png.write('89504e470d0a1a0a', 'hex')
      png.writeUInt32BE(width, 16)
      png.writeUInt32BE(height, 20)
      await write(path, png)
    }
  })

  afterEach(async () => rm(directory, { recursive: true, force: true }))

  it.each([
    [true, false],
    [false, true],
  ])(
    'regenerates headers from preview=%s to preview=%s',
    async (first, second) => {
      const before = await writeHeaders(first)
      const paths = await verifyStaticOutput(directory, content, first)
      const after = await writeHeaders(second)
      expect(await verifyStaticOutput(directory, content, second)).toEqual(
        paths,
      )
      const withoutPreview = (headers: string) =>
        headers.replace('  X-Robots-Tag: noindex, nofollow\n', '')
      expect(withoutPreview(before)).toBe(withoutPreview(after))
      expect(
        parseHeaders(first ? before : after).get('/*')?.['X-Robots-Tag'],
      ).toBe('noindex, nofollow')
      expect(parseHeaders(first ? after : before).get('/*')).not.toHaveProperty(
        'X-Robots-Tag',
      )
    },
  )

  it('rejects output with the wrong indexing policy in either direction', async () => {
    await writeHeaders(true)
    await expect(verifyStaticOutput(directory, content, false)).rejects.toThrow(
      'indexing policy',
    )
    await writeHeaders(false)
    await expect(verifyStaticOutput(directory, content, true)).rejects.toThrow(
      'indexing policy',
    )
  })

  it('rejects a missing or invalid résumé PDF', async () => {
    await writeHeaders(true)
    await write('resume.pdf', 'incomplete download')
    await expect(verifyStaticOutput(directory, content, true)).rejects.toThrow(
      'Invalid résumé PDF',
    )
    await rm(join(directory, 'resume.pdf'))
    await expect(verifyStaticOutput(directory, content, true)).rejects.toThrow(
      'resume.pdf',
    )
  })
})
