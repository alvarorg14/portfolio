import { expect, test } from 'vitest'
import { loadContent } from '../../scripts/content'
import { readStackGeometry } from '../../scripts/platform-stack'
import { layerCopySchema } from '../../shared/content/schema'
import { selectLayers } from '../../shared/content/views'
import { paletteIndex, searchPalette } from '../../shared/content/palette'
import { parseCommand, terminalOutput } from '../../shared/content/terminal'
import {
  primaryActivation,
  restoreTheme,
  saveTheme,
} from '../../shared/content/interactions'
import layerCopy from '../../content/en/layers.json' with { type: 'json' }
import aboutReview from './fixtures/about-review.json'

const data = loadContent()
const cards = data.catalog.cards
const groups = paletteIndex(
  cards,
  data.identity.displayName,
  'dark',
  data.identity.hasContributions,
  data.resume.certifications,
  data.backgroundLinks,
)
const results = (query: string) =>
  searchPalette(groups, query).flatMap(({ options }) => options)
const output = (command: string) =>
  terminalOutput(parseCommand(command), data.resume, cards)

test('projects preview the canonical cards and verified sources without article bodies', () => {
  expect(data.previews).toHaveLength(6)
  expect(
    data.previews.map(({ source, ...card }) => {
      expect(source).toEqual(
        data.details.find(({ slug }) => slug === card.slug)?.source,
      )
      return card
    }),
  ).toEqual(cards)
  expect(
    data.previews.find(({ slug }) => slug === 'multicloud-gitops')?.source.kind,
  ).toBe('org')
})

test('keeps canonical layer labels, technology order and destinations even when shuffled', () => {
  const shuffled = layerCopySchema.parse(layerCopy.toReversed())
  const layers = selectLayers(shuffled, data)
  expect(
    layers.map(({ marker, title, shortTitle, technologies, action, href }) => [
      marker,
      title,
      shortTitle ?? title,
      technologies,
      action,
      href,
    ]),
  ).toEqual([
    [
      'l3',
      'Developer Platform',
      'Developer Platform',
      ['GitHub', 'GitHub Actions', 'Argo CD', 'Sonar', 'JFrog', 'Backstage'],
      'Explore Multicloud GitOps',
      '/projects/multicloud-gitops/',
    ],
    [
      'l2',
      'AI Infrastructure',
      'AI Infrastructure',
      ['vLLM', 'LiteLLM', 'GPUs'],
      'Explore my work at Unicaja',
      '/experience/unicaja-platform-ai/',
    ],
    [
      'l1',
      'Infrastructure & Observability',
      'Infrastructure',
      ['Kubernetes', 'Terraform', 'Prometheus', 'Grafana'],
      'Explore Local PVC Exporter',
      '/projects/local-pvc-exporter/',
    ],
    [
      'l0',
      'Cloud & Bare Metal',
      'Cloud & Bare Metal',
      ['AWS', 'Google Cloud (GCP)', 'Bare metal'],
      'View full experience',
      '/experience/',
    ],
  ])
  expect(layers).toEqual(data.layers)
  expect(layers.every(({ contribution }) => !contribution)).toBe(true)
  expect(readStackGeometry().plates.map(({ marker }) => marker)).toEqual([
    'l0',
    'l1',
    'l2',
    'l3',
  ])
})

test('rejects invalid layers and broken destinations', () => {
  const copy = layerCopySchema.parse(layerCopy)
  expect(() => layerCopySchema.parse(copy.slice(0, 3))).toThrow()
  expect(() => layerCopySchema.parse([copy[0], ...copy.slice(0, 3)])).toThrow(
    'unique',
  )
  for (const invalid of [
    { marker: 'l4' },
    { title: '' },
    { shortTitle: ' ' },
    { shortTitle: 1 },
    { narrative: ' ' },
    { action: '' },
    { technologies: [] },
    { technologies: [' '] },
    { destination: { kind: 'link' } },
    { unknownField: true },
  ]) {
    expect(() =>
      layerCopySchema.parse([{ ...copy[0], ...invalid }, ...copy.slice(1)]),
    ).toThrow()
  }
  for (const destination of [
    { kind: 'section', id: 'projects' },
    { kind: 'section', id: 'https://example.com' },
    { kind: 'section', id: 'experience', url: '/projects/' },
  ]) {
    expect(() =>
      layerCopySchema.parse([{ ...copy[0], destination }, ...copy.slice(1)]),
    ).toThrow()
  }
  for (const destination of [
    { kind: 'project', slug: 'missing' },
    { kind: 'contribution', id: 'missing' },
    { kind: 'role', id: 'devops-masters' },
  ]) {
    const bad = layerCopySchema.parse([
      { ...copy[0], destination },
      ...copy.slice(1),
    ])
    expect(() => selectLayers(bad, data)).toThrow('unknown')
  }
})

test('normalizes palette aliases and all tags and ranks exact matches first', () => {
  for (const query of [' ALVARO ', 'Álvaro']) {
    expect(results(query).map(({ id }) => id)).toEqual(['home'])
  }
  expect(results('resume')[0]?.id).toBe('resume')
  expect(results('litellm')).toEqual([])
  expect(results('open source')).toEqual([])
  expect(results('projects').map(({ id }) => id)).toEqual(
    expect.arrayContaining(['catalog', 'projects']),
  )
  expect(results(' spring    boot ').map(({ label }) => label)).toEqual([
    'MowerCare',
  ])
  expect(
    results('kubernetes')
      .filter((result) => result.slug)
      .map(({ slug }) => slug),
  ).toEqual(['local-pvc-exporter', 'multicloud-gitops', 'kubewattch'])
  expect(results('reviewforge')[0]?.slug).toBe('reviewforge')
  expect(results('ckad')[0]?.destination).toEqual({
    kind: 'link',
    href: '/certifications/ckad/',
  })
  expect(results('certifications')[0]?.destination).toEqual({
    kind: 'link',
    href: '/certifications/',
  })
  expect(results('kubestronaut')[0]?.destination).toEqual({
    kind: 'link',
    href: '/certifications/#kubestronaut',
  })
  expect(results('Empathy.co').map(({ id }) => id)).toEqual([
    'role-empathy-platform',
    'role-empathy-backend',
    'role-empathy-associate-backend',
  ])
  expect(results('Backend Software Engineer')[0]?.id).toBe(
    'role-empathy-backend',
  )
  expect(results('Unicaja')[0]?.id).toBe('role-unicaja-platform-ai')
  expect(results('UNIR')[0]?.id).toBe('degree-devops-masters')
  expect(results('Oviedo')[0]?.id).toBe('degree-software-engineering-bachelors')
  expect(results('Education')[0]?.destination).toEqual({
    kind: 'link',
    href: '/education/',
  })
  expect(results('').map(({ id }) => id)).toEqual([
    'resume',
    'catalog',
    'experience',
    'terminal',
    'download',
    'theme',
    'home',
  ])
  expect(results('[?')).toEqual([])
})

test('indexes the story only as a page action and preserves section destinations', () => {
  for (const { query, label, href } of [
    ...aboutReview.palette,
    ...[' BIOGRAPHY ', ' My   story '].map((query) => ({
      ...aboutReview.palette[0]!,
      query,
    })),
  ]) {
    expect(results(query)).toMatchObject([
      { label, destination: { kind: 'link', href } },
    ])
  }
  expect(
    groups
      .find(({ label }) => label === 'Actions')
      ?.options.map(({ id }) => id),
  ).toContain('about')
  const withContributions = paletteIndex(
    cards,
    data.identity.displayName,
    'dark',
    true,
    data.resume.certifications,
    data.backgroundLinks,
  )
  expect(
    withContributions
      .find(({ label }) => label === 'Sections')
      ?.options.map(({ id }) => id),
  ).toEqual(['home', 'projects', 'open-source', 'contact'])
})

test('reads only a valid theme, tolerates failed access and saves an explicit choice', () => {
  expect(restoreTheme(() => 'light')).toBe('light')
  for (const value of ['dark', 'LIGHT', 'sepia', null])
    expect(restoreTheme(() => value)).toBe('dark')
  const blocked = () => {
    throw new Error('Storage disabled')
  }
  expect(restoreTheme(blocked)).toBe('dark')
  expect(() => saveTheme('light', blocked)).not.toThrow()
  let preference: string | undefined
  saveTheme('dark', (value) => {
    preference = value
  })
  expect(preference).toBe('dark')
})

test('enhances only unmodified, unhandled primary link activations', () => {
  const click = {
    button: 0,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    shiftKey: false,
    defaultPrevented: false,
  }
  expect(primaryActivation(click)).toBe(true)
  expect(primaryActivation({ ...click, button: 1 })).toBe(false)
  for (const key of [
    'ctrlKey',
    'altKey',
    'metaKey',
    'shiftKey',
    'defaultPrevented',
  ]) {
    expect(primaryActivation({ ...click, [key]: true })).toBe(false)
  }
})

test('parses only complete allowed commands and yields bounded errors', () => {
  for (const command of [
    'help',
    'whoami',
    'about',
    'contact',
    'experience',
    'education',
    'skills',
    'certifications',
    'projects',
    'clear',
    'exit',
  ]) {
    expect(parseCommand(`  ${command.toUpperCase()}  `)).toEqual({
      kind: command,
    })
  }
  for (const kind of [
    'projects',
    'experience',
    'education',
    'certifications',
  ]) {
    expect(parseCommand(`KUBECTL  get  ${kind}`)).toEqual({ kind })
  }
  expect(parseCommand('kubectl get skills -o yaml')).toEqual({ kind: 'yaml' })
  expect(parseCommand('projects --filter   Spring Boot')).toEqual({
    kind: 'filter',
    value: 'spring boot',
  })
  expect(parseCommand('  ')).toEqual({ kind: 'empty' })
  for (const command of [
    'projects --filter',
    'kubectl describe project',
    'kubectl get skills -o',
    'kubectl get',
  ]) {
    expect(parseCommand(command)).toMatchObject({
      kind: 'error',
      message: expect.stringMatching(/^Usage:/),
    })
  }
  for (const command of [
    'help; exit',
    'projects && help',
    'kubectl get projects -o yaml',
    'projects --filter go -x',
    'kubectl describe project a b',
    '<img src=x>',
    'help\nexit',
    'help extra',
    'kubectl get about',
  ]) {
    expect(parseCommand(command)).toMatchObject({
      kind: 'error',
      message: expect.stringMatching(/^Unknown command/),
    })
  }
  expect(parseCommand('help'.padEnd(257))).toMatchObject({
    kind: 'error',
    message: expect.stringContaining('256'),
  })
})

test('renders deterministic public output for every terminal form', () => {
  const serialized = (command: string) => JSON.stringify(output(command))
  expect(serialized('help')).toContain('exit')
  expect(serialized('help')).toContain('whoami (about)')
  expect(serialized('whoami')).toContain('Álvaro')
  expect(output('whoami')[1]).toEqual({
    kind: 'text',
    text: 'I build internal developer platforms, automate software delivery and operate scalable cloud and AI infrastructure. Currently working on AI infrastructure at Unicaja.',
  })
  const { label, href } = aboutReview.terminal
  expect(output('whoami')).toMatchObject([
    { kind: 'text' },
    { kind: 'text' },
    { kind: 'list', items: [{ text: '', link: { label, href } }] },
  ])
  expect(output('about')).toEqual(output('whoami'))
  expect(serialized('contact')).toContain('https://www.linkedin.com/')
  expect(serialized('kubectl get experience')).toBe(serialized('experience'))
  expect(output('experience')[0]).toMatchObject({
    items: data.resume.experience.map(({ title, path, employer }) => ({
      link: { label: title, href: path },
      text: expect.stringContaining(employer),
    })),
  })
  expect(serialized('experience')).toContain('Oct 2026 – Present')
  expect(serialized('kubectl get education')).toBe(serialized('education'))
  expect(output('education')[0]).toMatchObject({
    items: data.resume.education.map(({ title, path, issuer }) => ({
      link: { label: title, href: path },
      text: expect.stringContaining(issuer),
    })),
  })
  expect(serialized('certifications')).toContain('CKAD')
  expect(serialized('certifications')).toContain('/certifications/ckad/')
  expect(serialized('certifications')).toContain(
    '/certifications/#kubestronaut',
  )
  expect(serialized('certifications')).not.toContain('CKA ·')
  expect(serialized('kubectl get certifications')).toBe(
    serialized('certifications'),
  )
  expect(output('skills')[0]).toMatchObject({
    items: expect.arrayContaining([
      {
        text: 'Platform & Cloud: AWS, Google Cloud, Kubernetes, Terraform, Helm',
      },
      {
        text: 'Delivery & Observability: GitOps, Argo CD, GitHub Actions, Prometheus, Grafana',
      },
    ]),
  })
  expect(serialized('projects')).toBe(serialized('kubectl get projects'))
  expect(output('projects --filter kubernetes')[0]).toMatchObject({
    items: ['local-pvc-exporter', 'multicloud-gitops', 'kubewattch'].map(
      (text) => ({ text }),
    ),
  })
  expect(serialized('projects --filter spring boot')).toContain('MowerCare')
  expect(serialized('projects --filter spring')).toContain('No projects')
  for (const { slug, path, summary } of cards) {
    expect(output(`kubectl describe project ${slug}`)).toMatchObject([
      { items: [{ link: { href: path } }] },
      { text: summary },
      { kind: 'text' },
    ])
  }
  expect(serialized('kubectl describe project missing')).toContain(
    'kubectl get projects',
  )
  const yaml = output('kubectl get skills -o yaml')[0]
  expect(yaml).toMatchObject({
    kind: 'pre',
    text: data.resume.skills
      .flatMap(({ label, technologies }) => [
        `${JSON.stringify(label)}:`,
        ...technologies.map((tag) => `  - ${JSON.stringify(tag)}`),
      ])
      .join('\n'),
  })
  expect(output('clear')).toEqual([])
  expect(output('exit')).toEqual([])
})
