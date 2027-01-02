import { describe, expect, it } from 'vitest'
import portfolio from '../../content/en/portfolio.json'
import copy from '../../content/en/homepage.json'
import layers from '../../content/en/layers.json'
import { paletteIndex, searchPalette } from '../../shared/content/palette'
import { layerCopySchema, portfolioSchema } from '../../shared/content/schema'
import {
  contributionAction,
  selectLayers,
  selectPortfolio,
} from '../../shared/content/views'

describe('canonical portfolio projections', () => {
  it('resolves four roles, groups the homepage backend timeline and sorts all six projects', () => {
    const input = portfolioSchema.parse({
      ...portfolio,
      projects: portfolio.projects.toReversed(),
    })
    const { homepage, resume, catalog } = selectPortfolio(input, copy)
    expect(homepage.currentEmployer).toBe('Unicaja')
    expect(resume.experience).toHaveLength(4)
    expect(homepage.experience).toHaveLength(3)
    expect(homepage.experience[2]).toMatchObject({
      start: '2022',
      end: '2026',
      title: 'Backend engineering at Empathy.co',
      links: [
        {
          id: 'empathy-backend',
          start: '2024',
          end: '2026',
          path: '/experience/empathy-backend/',
        },
        {
          id: 'empathy-associate-backend',
          start: '2022',
          end: '2024',
          path: '/experience/empathy-associate-backend/',
        },
      ],
    })
    expect(homepage.projects.map(({ slug }) => slug)).toEqual([
      'local-pvc-exporter',
      'openlicensd',
      'multicloud-gitops',
    ])
    expect(catalog.cards.map(({ slug }) => slug)).toEqual([
      ...homepage.projects.map(({ slug }) => slug),
      'kubewattch',
      'reviewforge',
      'mowercare',
    ])
    expect(homepage.education[0]?.relatedProjects[0]?.path).toBe(
      '/projects/multicloud-gitops/',
    )
  })

  it('updates all employer views and resolves a degree reference outside the featured subset', () => {
    const data = portfolioSchema.parse(portfolio)
    data.employers.unicaja = 'Example employer'
    data.education[0]!.projectSlugs = ['mowercare']
    const { homepage, resume } = selectPortfolio(data, copy)
    expect(homepage.currentEmployer).toBe('Example employer')
    expect(homepage.experience[0]?.links[0]?.employer).toBe('Example employer')
    expect(resume.currentEmployer).toBe('Example employer')
    expect(resume.experience[0]?.employer).toBe('Example employer')
    expect(homepage.education[0]?.relatedProjects[0]?.path).toBe(
      '/projects/mowercare/',
    )
    expect(resume.education[0]?.relatedProjects[0]?.path).toBe(
      '/projects/mowercare/',
    )
  })

  it('rejects duplicate ranks, slugs, artwork, display order, and entry IDs', () => {
    const input = structuredClone(portfolio)
    input.projects[1] = { ...input.projects[0]!, title: 'Duplicate' }
    input.experience[1]!.id = input.experience[0]!.id
    const parse = () => portfolioSchema.parse(input)
    expect(parse).toThrow('distinct ranks')
    expect(parse).toThrow('slugs must be unique')
    expect(parse).toThrow('Artwork keys must be unique')
    expect(parse).toThrow('display orders must be unique')
    expect(parse).toThrow('Entry IDs must be unique')
  })

  it('rejects unsafe and noncanonical links', () => {
    const input = structuredClone(portfolio)
    input.profile.links.linkedin = 'javascript:alert(1)'
    input.projects[2]!.source.url = 'https://github.com/unir-tfm-devops/repo'
    const result = portfolioSchema.safeParse(input)
    expect(result.error?.issues.map(({ path }) => path)).toEqual(
      expect.arrayContaining([
        ['profile', 'links', 'linkedin'],
        ['projects', 2, 'source', 'url'],
      ]),
    )
  })

  it('rejects mismatched artwork, unknown employers and unknown thesis references', () => {
    const input = structuredClone(portfolio)
    input.projects[0]!.illustrationKey = 'multicloud-gitops'
    expect(() => portfolioSchema.parse(input)).toThrow('artwork key must match')
    input.projects[0]!.illustrationKey = input.projects[0]!.slug
    input.education[0]!.projectSlugs = ['unknown-project']
    input.experience[0]!.employerId = 'unknown-employer'
    expect(() => portfolioSchema.parse(input)).toThrow('Unknown project slug')
    expect(() => portfolioSchema.parse(input)).toThrow('Unknown employer')
  })

  it('requires the current role ID to resolve to the sole open-ended role', () => {
    const input = structuredClone(portfolio)
    input.profile.currentRoleId = 'unknown-role'
    expect(() => portfolioSchema.parse(input)).toThrow(
      'sole open-ended experience role',
    )
    input.profile.currentRoleId = portfolio.profile.currentRoleId
    input.experience[1]!.end = null
    expect(() => portfolioSchema.parse(input)).toThrow(
      'sole open-ended experience role',
    )
  })
})

it('projects approved copy and empty contributions and supports future populated views', () => {
  const input = portfolioSchema.parse(portfolio)
  const views = selectPortfolio(input, copy)
  expect(views.homepage.profile.headline).toEqual([
    'Platform Engineer',
    'DevOps & AI',
  ])
  expect(views.homepage.profile.introduction).toBe(
    'I build internal developer platforms, automate software delivery and operate scalable cloud and AI infrastructure.',
  )
  expect(views.resume.introduction).toBe(views.homepage.profile.introduction)
  expect(views.resume.currentRoleIntro).toBe(
    'Currently working on AI infrastructure at',
  )
  expect(views.identity.hasContributions).toBe(false)
  expect(views.homepage.contributions).toEqual([])
  expect(views.resume.contributions).toEqual([])

  const contribution = {
    id: 'synthetic-pr',
    title: 'Synthetic contribution',
    summary: 'Example contribution summary.',
    attribution: 'co-author' as const,
    pullRequestUrl: 'https://github.com/example/fixture/pull/42',
  }
  const populated = selectPortfolio(
    portfolioSchema.parse({ ...input, contributions: [contribution] }),
    copy,
  )
  expect(populated.identity.hasContributions).toBe(true)
  expect(populated.homepage.contributions).toEqual([contribution])
  expect(populated.resume.contributions).toEqual([contribution])
  expect(contributionAction(contribution.pullRequestUrl)).toBe('View PR #42')
  const groups = paletteIndex(
    populated.catalog.cards,
    populated.identity.displayName,
    'dark',
    populated.identity.hasContributions,
    populated.resume.certifications,
    populated.backgroundLinks,
  )
  expect(
    searchPalette(groups, 'open source')[0]?.options[0]?.destination,
  ).toEqual({
    kind: 'link',
    href: '/#open-source',
  })
  const copyWithContribution = layerCopySchema.parse(
    layers.map((layer) =>
      layer.marker === 'l2'
        ? {
            ...layer,
            destination: { kind: 'contribution', id: contribution.id },
          }
        : layer,
    ),
  )
  expect(
    selectLayers(copyWithContribution, populated).find(
      ({ marker }) => marker === 'l2',
    ),
  ).toMatchObject({
    href: '/#open-source',
    contribution,
  })
})
