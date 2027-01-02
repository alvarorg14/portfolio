import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import background from '../../content/en/background.json'
import portfolio from '../../content/en/portfolio.json'
import { loadContent, root } from '../../scripts/content'
import { compileStudy } from '../../scripts/markdown'
import { articleSections } from '../../shared/content/views'
import {
  catalogFilters,
  filterProjects,
  technologyKey,
  technologyOptions,
} from '../../shared/content/catalog'

const markdown = `${articleSections.map(([, title]) => `## ${title}\n\nExample text.`).join('\n\n')}\n\n## Evidence\n\n- [Example code](https://github.com/example/project)\n`
const targets = new Map([['/projects/', new Set(['main-content'])]])
const compile = (input: string) => compileStudy(input, 'example.md', targets)

test('compiles structured paragraphs and validates external and internal links', () => {
  const study = compile(
    markdown.replace(
      'Example text.',
      'See [the catalog](/projects/#main-content) and [the source](https://github.com/example/project).',
    ),
  )
  expect(study.sections.overview[0]).toEqual([
    { text: 'See ' },
    { text: 'the catalog', href: '/projects/#main-content' },
    { text: ' and ' },
    { text: 'the source', href: 'https://github.com/example/project' },
    { text: '.' },
  ])
  expect(study.evidence[0]?.label).toBe('Example code')
})

test.each([
  ['## Decision\n\n## Decision', 'Duplicate heading'],
  ['## Unknown', 'Unknown heading'],
  ['## Decision\n', 'Missing or empty section'],
  ['<img src=x onerror=alert(1)>', 'HTML and embeds'],
  ['![Example](https://github.com/example/project)', 'Image embeds'],
  ['[Example](javascript:alert)', 'Unsafe or unknown link'],
  ['[Example](/projects/../)', 'Unsafe or unknown link'],
  [
    '[Example](https://github.com/example/../private)',
    'Unsafe or unknown link',
  ],
  ['[Example](/projects/#missing)', 'Unsafe or unknown link'],
  ['[Example](//github.com/example/project)', 'Unsafe or unknown link'],
])('rejects invalid authored input %s', (value, message) => {
  const section = value.startsWith('##')
    ? markdown.replace('## Decision\n\nExample text.', value)
    : markdown.replace('Example text.', value)
  expect(() => compile(section)).toThrow(message)
  expect(() => compile(section)).toThrow('example.md')
})

test('loads the checked-in assets and fails on missing and unreferenced files', () => {
  const shipped = loadContent()
  expect(shipped.details).toHaveLength(6)
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-content-'))
  try {
    cpSync(join(root, 'content'), join(directory, 'content'), {
      recursive: true,
    })
    cpSync(join(root, 'data'), join(directory, 'data'), { recursive: true })
    cpSync(join(root, 'public'), join(directory, 'public'), { recursive: true })
    const newRole = {
      ...portfolio.experience[3]!,
      id: 'example-role',
      start: '2021',
      end: '2022',
    }
    const route = '/experience/example-role/'
    writeFileSync(
      join(directory, 'content/en/portfolio.json'),
      JSON.stringify({
        ...portfolio,
        experience: [...portfolio.experience, newRole],
      }),
    )
    expect(() => loadContent(directory)).toThrow('missing role ID example-role')
    writeFileSync(
      join(directory, 'content/en/background.json'),
      JSON.stringify({
        ...background,
        roles: [
          { ...background.roles[3], id: newRole.id },
          ...background.roles,
        ],
      }),
    )
    const expanded = loadContent(directory)
    expect(expanded.routes).toHaveLength(shipped.routes.length + 1)
    expect(expanded.routes).toEqual(
      expect.arrayContaining([...shipped.routes, route]),
    )
    expect(expanded.roleDetails.at(-1)).toMatchObject({
      path: route,
      neighbors: { newer: { id: 'empathy-associate-backend' } },
    })
    const unexpected = join(directory, 'content/en/projects/extra.md')
    writeFileSync(unexpected, markdown)
    expect(() => loadContent(directory)).toThrow('Unexpected case-study file')
    rmSync(unexpected)
    rmSync(join(directory, 'public/images/portrait.webp'))
    expect(() => loadContent(directory)).toThrow('Missing portfolio asset')
    rmSync(join(directory, 'content/en/projects/mowercare.md'))
    expect(() => loadContent(directory)).toThrow(
      'Missing case-study files: mowercare.md',
    )
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('normalizes technology keys and combines query filters without accepting unknown values', () => {
  const {
    catalog: { cards },
  } = loadContent()
  const keys = new Set(technologyOptions(cards).map(({ value }) => value))
  expect(technologyKey('  Spríng Boot  ')).toBe('spring-boot')
  expect(catalogFilters({ tech: ['go', 'kubernetes'], q: null }, keys)).toEqual(
    { tech: '', q: '' },
  )
  expect(catalogFilters({ tech: 'unknown', q: '  PVC  ' }, keys)).toEqual({
    tech: '',
    q: 'PVC',
  })
  expect(
    filterProjects(cards, catalogFilters({ tech: 'Spring Boot' }, keys)).map(
      ({ slug }) => slug,
    ),
  ).toEqual(['mowercare'])
  expect(
    filterProjects(
      cards,
      catalogFilters({ q: 'gó', tech: 'prometheus' }, keys),
    ).map(({ slug }) => slug),
  ).toEqual(['local-pvc-exporter', 'kubewattch'])
})
