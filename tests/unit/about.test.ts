import { expect, test } from 'vitest'
import draft from '../../content/en/about.json'
import manifest from '../../content/en/portfolio.json'
import { loadContent } from '../../scripts/content'
import { aboutSchema, selectAbout } from '../../shared/content/about'
import { paletteIndex } from '../../shared/content/palette'
import { aboutPath, projectPath, rolePath } from '../../shared/content/paths'
import { selectPageMetadata } from '../../shared/content/production'
import { portfolioSchema } from '../../shared/content/schema'
import { parseCommand, terminalOutput } from '../../shared/content/terminal'
import review from './fixtures/about-review.json'

const copy = aboutSchema.parse(draft)
const portfolio = portfolioSchema.parse(manifest)

test('builds one canonical About page from the supplied story and public records', () => {
  const content = loadContent()
  const { about, routes } = content
  expect(routes).toHaveLength(review.expectedPageCount)
  expect(routes.filter((route) => route === aboutPath)).toEqual([review.path])
  expect(about).toMatchObject({
    description: draft.description,
    lead: draft.lead,
    origin: draft.origin,
    current: { paragraphs: draft.current.paragraphs },
    lab: {
      intro: draft.lab.intro,
      examples: draft.lab.examples.map(({ question, text }) => ({
        question,
        text,
      })),
    },
    closing: draft.closing,
  })
  expect(
    about.lab.examples.map(({ title, path }) => ({ label: title, href: path })),
  ).toEqual(review.articleLinks.slice(3, 5))
  const metadata = selectPageMetadata(content)
  expect(metadata.pages[aboutPath]).toEqual({
    title: review.title,
    description: draft.description,
  })
  expect(new URL(aboutPath, metadata.origin).href).toBe(review.canonical)
  expect(content.homepage.profile.about).toEqual(manifest.profile.about)

  const palette = paletteIndex(
    content.catalog.cards,
    content.identity.displayName,
    'dark',
    content.identity.hasContributions,
    content.resume.certifications,
    content.backgroundLinks,
  )
  const terminal = terminalOutput(
    parseCommand('about'),
    content.resume,
    content.catalog.cards,
  )
  const sharedData = JSON.stringify([
    content.homepage,
    content.identity,
    content.resume,
    metadata,
    palette,
    terminal,
  ])
  for (const paragraph of [
    draft.lead,
    ...draft.origin.paragraphs,
    ...draft.current.paragraphs,
    draft.lab.intro,
    ...draft.lab.examples.map(({ text }) => text),
    draft.closing.text,
  ]) {
    expect(sharedData).not.toContain(paragraph)
  }
})

test('resolves renamed and reordered records by ID, including non-featured projects', () => {
  const edited = structuredClone(portfolio)
  edited.profile.displayName = 'Updated display name'
  edited.profile.location = 'Updated location'
  edited.employers.unicaja = 'Updated employer'
  edited.experience.reverse()
  edited.projects.reverse()
  const wattch = edited.projects.find(({ slug }) => slug === 'kubewattch')!
  expect(wattch.featuredRank).toBeUndefined()
  wattch.title = 'Updated project'
  const page = selectAbout(copy, edited)
  expect(page.profile).toEqual({
    displayName: edited.profile.displayName,
    location: edited.profile.location,
    avatarPath: edited.profile.avatarPath,
    links: edited.profile.links,
  })
  expect(page.current).toMatchObject({
    employer: 'Updated employer',
    path: rolePath(copy.current.roleId),
  })
  expect(page.lab.examples.map(({ title, path }) => [title, path])).toEqual([
    ['Local PVC Exporter', projectPath('local-pvc-exporter')],
    ['Updated project', projectPath('kubewattch')],
  ])
})

test('rejects stale role references and missing or wrong-kind projects', () => {
  expect(() =>
    selectAbout(
      { ...copy, current: { ...copy.current, roleId: 'empathy-platform' } },
      portfolio,
    ),
  ).toThrow(/current\.roleId.*empathy-platform/)
  const edited = structuredClone(portfolio)
  edited.experience.find(({ id }) => id === copy.current.roleId)!.end = '2027'
  expect(() => selectAbout(copy, edited)).toThrow(
    /current\.roleId.*unicaja-platform-ai/,
  )
  for (const slug of [
    'missing-project',
    'empathy-platform',
    'multicloud-gitops',
  ]) {
    expect(() =>
      selectAbout(
        {
          ...copy,
          lab: { ...copy.lab, examples: [{ ...copy.lab.examples[0]!, slug }] },
        },
        portfolio,
      ),
    ).toThrow(new RegExp(`lab\\.examples.*${slug}`))
  }
})

test('rejects empty or marked-up prose and invalid example references', () => {
  const sample = copy.lab.examples[0]!
  for (const [examples, issue] of [
    [[], 'too_small'],
    [[sample, sample], 'Project slugs must be unique'],
    [[{ ...sample, slug: '../../projects' }], 'slug'],
    [[{ ...sample, slug: 'https://github.com/alvarorg14' }], 'slug'],
    [[{ ...sample, href: projectPath(sample.slug) }], 'Unrecognized key'],
    [[{ ...sample, text: '   ' }], 'text'],
    [[{ ...sample, question: '<b>Question</b>' }], 'plain text'],
  ] as const) {
    expect(() =>
      aboutSchema.parse({ ...copy, lab: { ...copy.lab, examples } }),
    ).toThrow(issue)
  }
  for (const paragraphs of [[], ['   ']]) {
    expect(() =>
      aboutSchema.parse({ ...copy, origin: { ...copy.origin, paragraphs } }),
    ).toThrow('paragraphs')
  }
})
