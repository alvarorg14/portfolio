import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SaxesParser } from 'saxes'
import {
  selectPageMetadata,
  socialImage,
} from '../shared/content/production.ts'
import {
  aboutPath,
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
} from '../shared/content/paths.ts'
import type { loadContent } from './content.ts'
import { attr, htmlElements, textContent, type Element } from './html.ts'

type Content = ReturnType<typeof loadContent>

export function verifyPageMetadata(
  html: string,
  path: string,
  content: Content,
) {
  const elements = htmlElements(html)
  const { identity, details, homepage } = content
  function one(tag: string, match = (_element: Element) => true) {
    const matches = elements.filter(
      (element) => element.tagName === tag && match(element),
    )
    assert.equal(matches.length, 1, `Expected one ${tag} at ${path}`)
    return matches[0]!
  }
  const meta = (attribute: string, name: string) =>
    attr(
      one('meta', (element) => attr(element, attribute) === name),
      'content',
    )
  const description = meta('name', 'description')
  assert(description?.trim())
  const title = textContent(one('title'))
  if (
    path === aboutPath ||
    [
      certificationCatalogPath,
      educationCatalogPath,
      experienceCatalogPath,
    ].some((family) => path.startsWith(family))
  ) {
    const expected = selectPageMetadata(content).pages[path]
    assert.equal(title, expected?.title)
    assert.equal(description, expected?.description)
  }
  const canonical = new URL(path, identity.siteUrl).href
  const image = new URL(socialImage.path, identity.siteUrl).href
  assert.equal(attr(one('html'), 'lang'), 'en')
  assert.equal(
    attr(
      one('link', (element) => attr(element, 'rel') === 'canonical'),
      'href',
    ),
    canonical,
  )
  assert(
    !elements.some(
      (element) =>
        attr(element, 'name') === 'robots' &&
        attr(element, 'content')?.includes('noindex'),
    ),
  )
  for (const [name, expected] of Object.entries({
    title,
    description,
    type: 'website',
    url: canonical,
    image,
    'image:width': String(socialImage.width),
    'image:height': String(socialImage.height),
    'image:alt': socialImage.alt,
  }))
    assert.equal(meta('property', 'og:' + name), expected)
  for (const [name, expected] of Object.entries({
    title,
    description,
    card: 'summary_large_image',
    image,
    'image:alt': socialImage.alt,
  }))
    assert.equal(meta('name', 'twitter:' + name), expected)
  assert(
    elements.some(
      (element) =>
        attr(element, 'rel') === 'icon' &&
        attr(element, 'href') === '/images/monogram.svg',
    ),
  )
  assert(
    elements.some(
      (element) =>
        attr(element, 'rel') === 'icon' &&
        attr(element, 'href') === '/favicon.png',
    ),
  )
  const structured = elements
    .filter(
      (element) =>
        element.tagName === 'script' &&
        attr(element, 'type') === 'application/ld+json',
    )
    .map((element) => JSON.parse(textContent(element)))
  const work = details.find((detail) => detail.path === path)
  if (path === '/') {
    assert.equal(
      title,
      'Álvaro Rodríguez González — Platform Engineer, DevOps & AI',
    )
    assert.deepEqual(structured, [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': identity.siteUrl + '#person',
        name: identity.displayName,
        description,
        jobTitle: homepage.profile.headline[0],
        url: canonical,
        image: new URL(homepage.profile.avatarPath, identity.siteUrl).href,
        sameAs: [
          homepage.profile.links.github,
          homepage.profile.links.linkedin,
        ],
      },
    ])
  } else if (work) {
    assert.deepEqual(structured, [
      {
        '@context': 'https://schema.org',
        '@type': work.source.kind === 'repo' ? 'SoftwareSourceCode' : 'Thesis',
        '@id': canonical + '#work',
        name: work.title,
        description,
        url: canonical,
        author: {
          '@type': 'Person',
          '@id': identity.siteUrl + '#person',
          name: identity.displayName,
        },
        ...(work.source.kind === 'repo'
          ? { codeRepository: work.source.url }
          : {}),
      },
    ])
    const facts = elements.find(
      (element) => attr(element, 'aria-label') === 'GitHub repository facts',
    )
    if (work.github) {
      assert(facts && textContent(facts).includes(`${work.github.stars} star`))
      const release = work.github.latestRelease
      const releaseLink = facts.childNodes
        .flatMap((child) => ('childNodes' in child ? child.childNodes : []))
        .find((child) => 'tagName' in child && child.tagName === 'a') as
        Element | undefined
      assert.equal(releaseLink && attr(releaseLink, 'href'), release?.url)
    } else assert.equal(facts, undefined)
  } else assert.deepEqual(structured, [])
  return description!
}

export async function verifyDiscovery(
  directory: string,
  { identity, routes }: Content,
) {
  const sitemap = await readFile(join(directory, 'sitemap.xml'), 'utf8')
  const locations: string[] = []
  const stack: string[] = []
  const parser = new SaxesParser({ xmlns: true })
  parser.on('doctype', () => assert.fail('Unexpected sitemap DOCTYPE.'))
  parser.on('opentag', (tag) => {
    assert.equal(tag.uri, 'http://www.sitemaps.org/schemas/sitemap/0.9')
    assert.equal(tag.local, ['urlset', 'url', 'loc'][stack.length])
    stack.push(tag.local)
    if (tag.local === 'loc') locations.push('')
  })
  parser.on('text', (value) => {
    if (stack.at(-1) === 'loc') locations[locations.length - 1] += value
    else assert.equal(value.trim(), '')
  })
  parser.on('closetag', () => stack.pop())
  parser.write(sitemap).close()
  assert.deepEqual(
    locations,
    routes.map((path) => new URL(path, identity.siteUrl).href),
  )
  assert.equal(new Set(locations).size, routes.length)
  const robots = await readFile(join(directory, 'robots.txt'), 'utf8')
  assert.equal(
    robots,
    `User-agent: *\nAllow: /\nSitemap: ${identity.siteUrl}sitemap.xml\n`,
  )
  for (const [path, width, height] of [
    [socialImage.path, 1200, 630],
    ['/favicon.png', 32, 32],
  ] as const) {
    const png = await readFile(join(directory, path.slice(1)))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), width)
    assert.equal(png.readUInt32BE(20), height)
  }
}
