import { describe, expect, it } from 'vitest'
import portfolio from '../../content/en/portfolio.json'
import copy from '../../content/en/homepage.json'
import { portfolioSchema } from '../../shared/content/schema'
import { selectPortfolio } from '../../shared/content/views'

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
      employer: 'Empathy.co',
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
    expect(homepage.experience[0]?.employer).toBe('Example employer')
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
