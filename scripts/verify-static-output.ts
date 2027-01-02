import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { errorContent } from '../shared/content/production.ts'
import type { loadContent } from './content.ts'
import { distributionFiles } from './distribution.ts'
import { makeHeaders, parseHeaders } from './headers.ts'
import { verifyDiscovery } from './verify-metadata.ts'

export async function verifyStaticOutput(
  directory: string,
  content: ReturnType<typeof loadContent>,
  preview: boolean,
) {
  const paths = await distributionFiles(directory)
  const expectedHtml = [
    ...content.routes.map((route) => route.slice(1) + 'index.html'),
    '404.html',
  ].sort()
  assert.deepEqual(
    paths.filter((path) => path.endsWith('.html')),
    expectedHtml,
  )
  for (const path of expectedHtml) {
    const html = await readFile(join(directory, path), 'utf8')
    assert.match(html, /<h1(?:\s|>)/, `Missing page content in ${path}`)
    if (path === '404.html') {
      assert(html.includes(errorContent.title), 'Expected the branded 404.')
      assert(html.includes('name="robots" content="noindex"'))
    }
  }
  for (const route of content.routes) {
    const payload = route.slice(1) + '_payload.json'
    assert(paths.includes(payload), `Missing public file: ${payload}`)
  }
  assert(
    paths.some((path) => /^_nuxt\/.*\.js$/.test(path)),
    'Missing Nuxt JavaScript.',
  )
  const pdf = await readFile(join(directory, 'resume.pdf'))
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-', 'Invalid résumé PDF.')
  for (const { certificatePath } of content.certificationDetails) {
    if (!certificatePath) continue
    const asset = certificatePath.slice(1)
    assert(paths.includes(asset), `Missing public file: ${asset}`)
    const original = await readFile(
      new URL(`../public/${asset}`, import.meta.url),
    )
    const copy = await readFile(join(directory, asset))
    assert(
      copy.equals(original),
      `Certificate PDF changed during generation: ${asset}`,
    )
  }
  await verifyDiscovery(directory, content)
  const headers = await readFile(join(directory, '_headers'), 'utf8')
  const global = parseHeaders(headers).get('/*')
  assert.equal(
    global?.['X-Robots-Tag'],
    preview ? 'noindex, nofollow' : undefined,
    'Unexpected global indexing policy.',
  )
  assert.match(
    global?.['Content-Security-Policy'] ?? '',
    /frame-ancestors 'none'/,
  )
  assert(
    headers === (await makeHeaders(directory, paths, { preview })),
    `Invalid CSP, caching or indexing headers for ${preview ? 'Preview' : 'production'}.`,
  )
  return paths
}
