import { describe, expect, it } from 'vitest'
import homepage from '../../content/en/homepage.json'
import { homepageSchema } from '../../shared/content/schema'

describe('homepage content', () => {
  it('resolves the current employer and orders the three featured projects by rank', () => {
    const parsed = homepageSchema.parse({
      ...homepage,
      projects: homepage.projects.toReversed(),
    })
    expect(parsed.currentEmployer).toBe('Unicaja')
    expect(parsed.projects.map(({ slug }) => slug)).toEqual([
      'local-pvc-exporter',
      'openlicensd',
      'multicloud-gitops',
    ])
    expect(parsed.education[0]?.relatedProjects[0]?.source).toEqual({
      kind: 'org',
      url: 'https://github.com/unir-tfm-devops',
    })
  })

  it('rejects duplicate ranks and slugs', () => {
    const input = structuredClone(homepage)
    input.projects[1] = { ...input.projects[0], title: 'Duplicate' }
    expect(() => homepageSchema.parse(input)).toThrow('distinct ranks')
    expect(() => homepageSchema.parse(input)).toThrow('slugs must be unique')
  })

  it('rejects unsafe and noncanonical links', () => {
    const input = structuredClone(homepage)
    input.profile.links.linkedin = 'javascript:alert(1)'
    input.projects[2].source.url = 'https://github.com/unir-tfm-devops/repo'
    const result = homepageSchema.safeParse(input)
    expect(result.error?.issues.map(({ path }) => path)).toEqual(
      expect.arrayContaining([
        ['profile', 'links', 'linkedin'],
        ['projects', 2, 'source', 'url'],
      ]),
    )
  })

  it('rejects mismatched artwork and unknown thesis references', () => {
    const input = structuredClone(homepage)
    input.projects[0].illustrationKey = 'multicloud-gitops'
    expect(() => homepageSchema.parse(input)).toThrow('artwork key must match')
    input.projects[0].illustrationKey = input.projects[0].slug
    input.education[0].projectSlugs = ['unknown-project']
    expect(() => homepageSchema.parse(input)).toThrow('Unknown project slug')
  })

  it('requires the current role ID to resolve to the sole open-ended role', () => {
    const input = structuredClone(homepage)
    input.profile.currentRoleId = 'unknown-employer'
    expect(() => homepageSchema.parse(input)).toThrow(
      'sole open-ended experience role',
    )
    input.profile.currentRoleId = homepage.profile.currentRoleId
    input.experience[1].end = null
    expect(() => homepageSchema.parse(input)).toThrow(
      'sole open-ended experience role',
    )
  })
})
