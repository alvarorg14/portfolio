import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { attr, htmlElements } from './html.ts'

export const stableCache = 'public, max-age=0, must-revalidate'
export const immutableCache = 'public, max-age=31536000, immutable'
export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
}

export type HeaderRules = Map<string, Record<string, string>>

export function parseHeaders(text: string): HeaderRules {
  const rules: HeaderRules = new Map()
  let current: Record<string, string> | undefined
  for (const line of text.split('\n')) {
    if (line.length > 2000)
      throw new Error('Static header line exceeds 2,000 characters.')
    if (!line || line.startsWith('#')) continue
    if (/^\/(?:\*|[\w/.-]*)$/.test(line)) {
      if (rules.has(line)) throw new Error(`Duplicate header path: ${line}`)
      current = {}
      rules.set(line, current)
      if (rules.size > 100) throw new Error('Static headers exceed 100 rules.')
      continue
    }
    const header = /^ {2}([\w-]+): ([\x20-\x7e]+)$/.exec(line)
    if (!header || !current || Object.hasOwn(current, header[1]!))
      throw new Error('Invalid static header rule.')
    current[header[1]!] = header[2]!
  }
  return rules
}

const sha = (text: string) =>
  `'sha256-${createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64')}'`
export const fingerprinted = (path: string) =>
  /^_nuxt\/(?:[\w.-]+\.)?[\w-]{8}\.(?:js|css)$/.test(path)

export async function makeHeaders(
  directory: string,
  paths: string[],
  { preview = false } = {},
) {
  const scripts = new Set<string>()
  const styles = new Set<string>()
  let emptyStyleAttribute = false
  for (const path of paths.filter((path) => path.endsWith('.html'))) {
    const html = await readFile(join(directory, path), 'utf8')
    for (const element of htmlElements(html)) {
      if (
        element.attrs.some(({ name }) => name.startsWith('on')) ||
        attr(element, 'style')?.trim()
      ) {
        throw new Error(
          `Inline style or event handler in ${path} (${element.tagName}).`,
        )
      }
      emptyStyleAttribute ||= attr(element, 'style') === ''
      const { tagName, sourceCodeLocation: location } = element
      if (tagName !== 'style' && tagName !== 'script') continue
      if (
        attr(element, 'src') ||
        ['application/json', 'application/ld+json'].includes(
          attr(element, 'type') ?? '',
        )
      )
        continue
      if (!location?.startTag || !location.endTag)
        throw new Error(`Malformed inline ${tagName} in ${path}.`)
      const text = html.slice(
        location.startTag.endOffset,
        location.endTag.startOffset,
      )
      ;(tagName === 'script' ? scripts : styles).add(sha(text))
    }
  }
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${[...scripts].sort().join(' ')}`.trim(),
    "script-src-attr 'none'",
    `style-src 'self' ${[...styles].sort().join(' ')}`.trim(),
    emptyStyleAttribute
      ? `style-src-attr 'unsafe-hashes' ${sha('')}`
      : "style-src-attr 'none'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')

  const lines = [
    '# Generated from the final static output.',
    '/*',
    ...Object.entries({
      ...securityHeaders,
      'Content-Security-Policy': policy,
      ...(preview && { 'X-Robots-Tag': 'noindex, nofollow' }),
    }).map(([key, value]) => `  ${key}: ${value}`),
  ]
  const cachePaths = paths
    .map((path) => path.replace(/(^|\/)index\.html$/, '$1'))
    .filter((path) => path !== '_headers')
  // Workers revalidate assets by default. Prefer that fallback if the build outgrows its rule budget.
  for (const path of cachePaths.slice(0, 99)) {
    const cache =
      path === '404.html'
        ? 'no-store'
        : fingerprinted(path)
          ? immutableCache
          : stableCache
    lines.push('/' + path, '  Cache-Control: ' + cache)
  }
  const result = lines.join('\n') + '\n'
  parseHeaders(result)
  return result
}
