import { describe, expect, it, test } from 'vitest'
import {
  caseStudySchema,
  experienceRoleSchema,
  portfolioSchema,
  projectManifestSchema,
  projectSchema,
  type ExperienceRole,
  type Portfolio,
  type Project,
} from '../../shared/content/schema'

const illustrationKeys: Project['illustrationKey'][] = [
  'local-pvc-exporter',
  'openlicensd',
  'multicloud-gitops',
  'kubewattch',
  'reviewforge',
  'mowercare',
]

function makeProjects(): Project[] {
  return illustrationKeys.map((illustrationKey, index) => {
    const slug = illustrationKey
    return {
      slug,
      title: `Example ${index + 1}`,
      summary: 'A synthetic record for schema validation.',
      category: 'Example',
      technologies: ['Example technology'],
      displayOrder: index + 1,
      ...(index < 3 && { featuredRank: index + 1 }),
      illustrationKey,
      source: { kind: 'repo', url: `https://github.com/example/${slug}` },
      status: 'active',
      caseStudyPath: `projects/${slug}.md`,
    }
  })
}

const role: ExperienceRole = {
  id: 'example-role',
  employerId: 'example-employer',
  title: 'Example role',
  start: '2025-10',
  end: null,
  highlights: ['Example highlight.'],
  technologies: ['Example technology'],
  projectSlugs: ['local-pvc-exporter'],
}

function makePortfolio(): Portfolio {
  return {
    profile: {
      displayName: 'Example Name',
      location: 'Example City',
      headline: ['Example headline', 'Example specialty'],
      introduction: 'Example introduction.',
      currentRoleIntro: 'Currently at',
      currentRoleId: role.id,
      links: {
        github: 'https://github.com/example',
        linkedin: 'https://www.linkedin.com/in/example/',
        portfolio: 'https://alvarorg.com/',
      },
      about: ['Example paragraph.'],
      avatarPath: '/images/portrait.webp',
      languages: [{ name: 'English' }],
    },
    employers: { 'example-employer': 'Example employer' },
    experience: [role],
    education: [],
    certifications: [],
    skills: [],
    contributions: [],
    projects: makeProjects(),
  }
}

describe('editorial content schemas', () => {
  it('accepts a complete synthetic portfolio and preserves date precision', () => {
    expect(portfolioSchema.parse(makePortfolio()).experience).toEqual([role])
    expect(experienceRoleSchema.parse({ ...role, end: '2025' }).end).toBe(
      '2025',
    )
  })

  it('rejects reversed date ranges and invalid months', () => {
    expect(
      experienceRoleSchema.safeParse({ ...role, end: '2025-09' }).success,
    ).toBe(false)
    expect(
      experienceRoleSchema.safeParse({ ...role, start: '2025-13' }).success,
    ).toBe(false)
  })

  it('requires the current role reference and every linked project to resolve', () => {
    const portfolio = makePortfolio()
    portfolio.profile.currentRoleId = 'unknown-role'
    portfolio.experience.push({
      ...role,
      id: 'another-role',
      projectSlugs: ['unknown-project'],
    })

    const result = portfolioSchema.safeParse(portfolio)
    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ['profile', 'currentRoleId'],
      ['experience', 1, 'projectSlugs', 0],
    ])
  })

  it('rejects duplicate project slugs or featured ranks and the wrong project counts', () => {
    const projects = makeProjects()
    const first = projects[0]!

    expect(projectManifestSchema.safeParse(projects.slice(1)).success).toBe(
      false,
    )
    expect(
      projectManifestSchema.safeParse([first, ...projects.slice(0, 5)]).success,
    ).toBe(false)
    expect(
      projectManifestSchema.safeParse(
        projects.map((project) => ({ ...project, featuredRank: undefined })),
      ).success,
    ).toBe(false)
    expect(
      projectManifestSchema.safeParse(
        projects.map((project) => ({
          ...project,
          featuredRank: project.featuredRank && 1,
        })),
      ).success,
    ).toBe(false)
  })

  it('checks asset keys, canonical sources, and the locale-relative case-study path', () => {
    const project = makeProjects()[0]!

    expect(
      projectSchema.safeParse({ ...project, illustrationKey: 'unknown' })
        .success,
    ).toBe(false)
    expect(
      projectSchema.safeParse({ ...project, caseStudyPath: '/tmp/project.md' })
        .success,
    ).toBe(false)
    expect(
      projectSchema.safeParse({
        ...project,
        source: { kind: 'org', url: 'https://github.com/example/repo' },
      }).success,
    ).toBe(false)
    expect(
      projectSchema.safeParse({
        ...project,
        source: {
          kind: 'repo',
          url: 'https://github.com.evil.example/example/repo',
        },
      }).success,
    ).toBe(false)
    expect(
      projectSchema.safeParse({
        ...project,
        source: { kind: 'repo', url: 'https://github.com/example/repo' },
      }).success,
    ).toBe(true)
  })

  it('rejects blank case-study sections and unsafe evidence destinations', () => {
    const caseStudy = {
      overview: 'Example overview.',
      problem: 'Example problem.',
      role: 'Example role.',
      solution: 'Example solution.',
      decision: 'Example decision.',
      tradeOff: 'Example trade-off.',
      limitations: 'Example limitation.',
      evidence: [{ label: 'Example', url: 'https://github.com/example/repo' }],
    }
    expect(caseStudySchema.safeParse(caseStudy).success).toBe(true)
    expect(
      caseStudySchema.safeParse({ ...caseStudy, limitations: '  ' }).success,
    ).toBe(false)
    expect(
      caseStudySchema.safeParse({
        ...caseStudy,
        evidence: [{ label: 'Example', url: 'javascript:example()' }],
      }).success,
    ).toBe(false)
  })
})

test('normalizes missing and empty editorial contributions and validates populated entries', () => {
  const { contributions: _removed, ...portfolio } = makePortfolio()
  const contribution = {
    id: 'example-pr',
    title: 'Synthetic change',
    summary: 'Example contribution summary.',
    attribution: 'co-author',
    pullRequestUrl: 'https://github.com/example/fixture/pull/1',
    mergeCommitUrl: `https://github.com/example/fixture/commit/${'a'.repeat(40)}`,
  }
  expect(portfolioSchema.parse(portfolio).contributions).toEqual([])
  expect(
    portfolioSchema.parse({ ...portfolio, contributions: [] }).contributions,
  ).toEqual([])
  expect(
    portfolioSchema.parse({ ...portfolio, contributions: [contribution] })
      .contributions,
  ).toEqual([contribution])
  for (const contributions of [
    null,
    [{}],
    [{ ...contribution, attribution: 'reviewer' }],
    [{ ...contribution, pullRequestUrl: 'https://example.com/pull/1' }],
    [contribution, contribution],
  ]) {
    expect(
      portfolioSchema.safeParse({ ...portfolio, contributions }).success,
    ).toBe(false)
  }
})
