import { expect, test } from 'vitest'
import background from '../../content/en/background.json'
import homepage from '../../content/en/homepage.json'
import portfolio from '../../content/en/portfolio.json'
import { loadContent } from '../../scripts/content'
import {
  backgroundSchema,
  selectBackground,
} from '../../shared/content/background'
import { displayPeriod } from '../../shared/content/editorial-date'
import { degreePath, rolePath } from '../../shared/content/paths'
import { portfolioSchema } from '../../shared/content/schema'
import { selectPortfolio } from '../../shared/content/views'
import expected from './fixtures/background-routes.json'

const select = (draft: unknown, source: unknown = portfolio) => {
  const validated = portfolioSchema.parse(source)
  return selectBackground(
    backgroundSchema.parse(draft),
    validated,
    selectPortfolio(validated, homepage),
  )
}

test('joins shipped details by ID and keeps the reviewed path and link contract', () => {
  const content = loadContent()
  const { roleDetails, degreeDetails } = select({
    ...background,
    roles: background.roles.toReversed(),
    degrees: background.degrees.toReversed(),
  })
  expect(roleDetails).toEqual(content.roleDetails)
  expect(degreeDetails).toEqual(content.degreeDetails)
  expect(content.routes).toHaveLength(expected.expectedPageCount)
  expect(new Set(content.routes).size).toBe(expected.expectedPageCount)
  expect(content.routes).toEqual(
    expect.arrayContaining(expected.pages.map(({ path }) => path)),
  )
  expect(
    content.homepage.experience.map(({ links }) => links.map(({ id }) => id)),
  ).toEqual(expected.homeRows)
  expect(
    content.layers.map(({ marker, action, href }) => ({
      marker,
      label: action,
      href,
    })),
  ).toEqual(expected.stackActions)

  for (const reference of expected.pages) {
    if (!reference.id) continue
    const detail = [...roleDetails, ...degreeDetails].find(
      ({ id }) => id === reference.id,
    )!
    expect(detail.path).toBe(reference.path)
    expect(detail.neighbors.newer?.id).toBe(reference.newer)
    expect(detail.neighbors.older?.id).toBe(reference.older)
    if ('independentWork' in detail) {
      expect(detail.independentWork.map(({ slug }) => slug)).toEqual(
        reference.independent,
      )
    } else {
      expect(detail.relatedProjects.map(({ slug }) => slug)).toEqual(
        reference.academic,
      )
    }
  }
  expect(
    content.details
      .filter(({ academicDegrees }) => academicDegrees.length)
      .map(({ slug, academicDegrees }) => [
        slug,
        academicDegrees.map(({ id }) => id),
      ]),
  ).toEqual([['multicloud-gitops', ['devops-masters']]])
  expect(
    roleDetails.filter(({ current }) => current).map(({ id }) => id),
  ).toEqual([portfolio.profile.currentRoleId])
  expect(displayPeriod(roleDetails[1]!.start, roleDetails[1]!.end)).toBe('2026')
})

test('preserves adjacent employer groups when the history includes a return to a company', () => {
  const [first, ...otherRoles] = portfolio.experience
  const returning = {
    ...otherRoles[0]!,
    id: 'earlier-position',
    employerId: 'unicaja',
    start: '2021',
    end: '2022',
  }
  const expanded = {
    ...portfolio,
    employers: { ...portfolio.employers, unicaja: 'Renamed employer' },
    experience: [first, ...otherRoles, returning],
  }
  const returned = select(
    {
      ...background,
      roles: [
        { ...background.roles[0], id: returning.id },
        ...background.roles,
      ],
    },
    expanded,
  )
  expect(
    returned.experience.employers.map(({ employer, roles }) => [
      employer,
      roles.map(({ id }) => id),
    ]),
  ).toEqual([
    ['Renamed employer', ['unicaja-platform-ai']],
    ['Empathy.co', expected.pages[0]!.entries!.slice(1)],
    ['Renamed employer', [returning.id]],
  ])
  expect(returned.roleDetails.at(-1)).toMatchObject({
    path: '/experience/earlier-position/',
    neighbors: { newer: { id: 'empathy-associate-backend' }, older: undefined },
  })
})

test('rejects invalid prose, missing or surplus copy, and unsafe or wrong-family references', () => {
  const invalid = structuredClone(background)
  invalid.roles.pop()
  expect(() => select(invalid)).toThrow('missing role ID')
  invalid.roles.push(invalid.roles[0]!)
  expect(() => select(invalid)).toThrow('duplicate role ID')
  invalid.roles[3] = { ...invalid.roles[0]!, id: 'devops-masters' }
  expect(() => select(invalid)).toThrow('unknown role ID')
  invalid.roles[3] = { ...background.roles[3]!, id: '../home' }
  expect(() => select(invalid)).toThrow()
  invalid.roles[3] = { ...background.roles[3]!, work: [] }
  expect(() => select(invalid)).toThrow()
  invalid.roles[3] = { ...background.roles[3]!, overview: ' ' }
  expect(() => select(invalid)).toThrow()
  invalid.roles[3] = { ...background.roles[3]!, overview: '<a>Work</a>' }
  expect(() => select(invalid)).toThrow('plain text')
  invalid.roles[3] = {
    ...background.roles[3]!,
    independentWork: [{ slug: 'missing', context: 'Example context' }],
  }
  expect(() => select(invalid)).toThrow('unknown independent project')
  invalid.roles[3]!.independentWork.push(invalid.roles[3]!.independentWork[0]!)
  expect(() => select(invalid)).toThrow('must be unique')
  expect(() => rolePath('example/other')).toThrow('Invalid role ID')
  expect(() => degreePath('%2e%2e')).toThrow('Invalid degree ID')
})

test('checks the homepage group and rejects duplicate academic references', () => {
  const input = structuredClone(portfolio)
  input.experience[3]!.employerId = 'unicaja'
  expect(() => select(background, input)).toThrow('same employer')
  input.experience[3]!.employerId = 'empathy'
  input.experience = [
    input.experience[0]!,
    input.experience[1]!,
    input.experience[3]!,
    input.experience[2]!,
  ]
  expect(() => select(background, input)).toThrow('ordered Empathy roles')
  input.education[0]!.projectSlugs = ['multicloud-gitops', 'multicloud-gitops']
  expect(() => select(background, input)).toThrow(
    'Project links must be unique',
  )
})

test('keeps canonical month precision while allowing shared years in a grouped period', () => {
  const input = structuredClone(portfolio)
  input.experience[3]!.end = '2024-12'
  const { roleDetails } = select(background, input)
  expect(roleDetails[2]?.start).toBe('2024')
  expect(roleDetails[3]?.end).toBe('2024-12')
})
