import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import journey from '../../content/en/kubestronaut.json' with { type: 'json' }
import portfolio from '../../content/en/portfolio.json' with { type: 'json' }
import cases from './fixtures/kubestronaut-cases.json' with { type: 'json' }
import aboutReview from './fixtures/about-review.json' with { type: 'json' }
import {
  resolveJourney,
  validateCertificationMark,
} from '../../scripts/certification-content.ts'
import { loadContent, root } from '../../scripts/content.ts'
import {
  credentialValidity,
  selectJourney,
} from '../../shared/content/certifications.ts'
import { certificationPath } from '../../shared/content/paths.ts'
import { selectPageMetadata } from '../../shared/content/production.ts'
import {
  certificationSchema,
  journeySchema,
  portfolioSchema,
} from '../../shared/content/schema.ts'

const {
  validFrom: _validFrom,
  validThrough: _validThrough,
  verificationUrl: _verificationUrl,
  ...ckad
} = certificationSchema.parse(portfolio.certifications[0])
const other = {
  id: 'github-actions',
  title: 'GitHub Actions',
  code: 'GH-ACTIONS',
  issued: '2026-12',
  issuer: 'GitHub',
  programUrl: 'https://github.com/certifications',
}
const verificationUrl =
  'https://www.credly.com/badges/12345678-2222-3333-4444-123456789abc/public_url'

type JourneyCase = {
  case: string
  asOf: string
  earnedIds: string[]
  validity?: Record<string, (string | undefined)[] | undefined>
  validityForAll?: string[]
  earned: number
  required: number
  confirmedActive: number
  upcoming: string[]
}
const scenarios: JourneyCase[] = cases

test.each(scenarios)('$case', (scenario) => {
  const { earnedIds, asOf } = scenario
  const milestones = journey.milestones.map(
    ({ id, focus, title, programUrl }) =>
      earnedIds.includes(id)
        ? { id, focus }
        : {
            id,
            focus,
            title: title ?? ckad.title,
            programUrl: programUrl ?? ckad.programUrl,
          },
  )
  const awards = earnedIds.map((id) => {
    const milestone = journey.milestones.find((item) => item.id === id)
    const [validFrom, validThrough] =
      scenario.validity?.[id] ?? scenario.validityForAll ?? []
    const award =
      id === 'ckad'
        ? ckad
        : milestone
          ? {
              id,
              issuer: ckad.issuer,
              code: id.toUpperCase(),
              title: milestone.title,
              programUrl: milestone.programUrl,
              issued: '2026',
            }
          : other
    return certificationSchema.parse({ ...award, validFrom, validThrough })
  })
  const data = resolveJourney({ ...journey, milestones }, awards, asOf)
  const result = selectJourney(awards, data, asOf)
  expect(result.earned).toBe(scenario.earned)
  expect(result.required).toHaveLength(scenario.required)
  expect(result.confirmedActive).toBe(scenario.confirmedActive)
  expect(result.upcoming.map(({ id }) => id)).toEqual(scenario.upcoming)
  expect(result.focus?.id).toBe(earnedIds.includes('cka') ? undefined : 'cka')
  expect(new Set(result.required.map(({ id }) => id)).size).toBe(
    scenario.required,
  )
  expect(
    result.required.every(
      ({ state, path }) => (state === 'earned') === Boolean(path),
    ),
  ).toBe(true)
  if (scenario.case === 'Expired')
    expect(result.validity.get('ckad')).toBe('expired')
  if (scenario.case === 'Renewed record')
    expect(result.validity.get('ckad')).toBe('active')
})

test('keeps coarse award dates independent from confirmed validity', () => {
  expect(credentialValidity({ ...ckad, issued: '2027-01' }, '2026-12-31')).toBe(
    'unearned',
  )
  expect(
    credentialValidity(
      { ...ckad, validFrom: '2027-02-01', validThrough: '2028-02-01' },
      '2027-01-02',
    ),
  ).toBe('pending')
  expect(
    credentialValidity({ ...ckad, validFrom: '2026-03-16' }, '2027-01-02'),
  ).toBe('unknown')
  const verified = certificationSchema.parse({ ...ckad, verificationUrl })
  expect(credentialValidity(verified, '2027-01-02')).toBe('unknown')
  expect(() =>
    resolveJourney(journey, [{ ...ckad, issued: '2027-02' }], '2027-01-02'),
  ).toThrow('ckad.issued')
})

test('only accepts canonical public verification destinations', () => {
  expect(
    certificationSchema.parse({ ...ckad, verificationUrl }).verificationUrl,
  ).toBe(verificationUrl)
  expect(certificationSchema.parse(ckad).verificationUrl).toBeUndefined()
  for (const url of [
    ckad.programUrl,
    verificationUrl + '?token=sample',
    verificationUrl + '#about',
    verificationUrl.replace('https://', 'http://'),
    verificationUrl.replace('www.credly.com', 'user@www.credly.com'),
    verificationUrl.replace('www.credly.com', 'www.credly.com.example.com'),
    verificationUrl.replace('public_url', 'redirect'),
    'https://www.credly.com/badges/not-a-uuid/public_url',
  ]) {
    expect(
      certificationSchema.safeParse({ ...ckad, verificationUrl: url }).success,
      url,
    ).toBe(false)
  }
})

test('rejects invalid date order, slug, local mark paths and duplicate references', () => {
  for (const invalid of [
    { validFrom: '2027-02-29' },
    { validFrom: '2027-02-30' },
    { validFrom: '2025-12-31' },
    { validFrom: '2027-03-16', validThrough: '2027-03-15' },
    { badgePath: '/images/certifications/../ckad.svg' },
    { certificatePath: '/documents/certifications/../ckad.pdf' },
    { certificatePath: 'https://www.cncf.io/ckad.pdf' },
    { certificatePath: '/documents/certifications/ckad.html' },
    { id: 'CKAD' },
    { code: 'ckad' },
    { projectSlugs: ['kubewattch', 'kubewattch'] },
    { summary: '  ' },
  ]) {
    expect(
      certificationSchema.safeParse({ ...ckad, ...invalid }).success,
      JSON.stringify(invalid),
    ).toBe(false)
  }
  expect(
    portfolioSchema.safeParse({ ...portfolio, certifications: [ckad, ckad] })
      .success,
  ).toBe(false)
  expect(
    portfolioSchema.safeParse({
      ...portfolio,
      certifications: [ckad, { ...other, code: ' CKAD ' }],
    }).success,
  ).toBe(false)
  expect(
    portfolioSchema.safeParse({
      ...portfolio,
      certifications: [{ ...ckad, projectSlugs: ['missing'] }],
    }).error?.issues[0]?.path,
  ).toEqual(['certifications', 0, 'projectSlugs', 0])
  expect(() => certificationPath('../ckad')).toThrow('Invalid certification ID')
})

test('rejects inconsistent policy schedules and missing or duplicate milestone metadata', () => {
  const fallback = journey.requirements[0]!
  const change = journey.requirements[1]!
  for (const requirements of [
    [],
    [change, fallback],
    [fallback, fallback, change],
    [fallback, change, change],
    [fallback, change, { ...change, effectiveFrom: '2027-02-01' }],
    [fallback, { ...change, effectiveFrom: '2027-02-29' }],
    [fallback, { ...change, ids: [...change.ids, 'ckne'] }],
    [fallback, { ...change, ids: [...change.ids, 'other'] }],
  ]) {
    expect(
      journeySchema.safeParse({ ...journey, requirements }).success,
      JSON.stringify(requirements),
    ).toBe(false)
  }
  expect(
    journeySchema.safeParse({ ...journey, studyFocus: 'missing' }).success,
  ).toBe(false)
  expect(
    journeySchema.safeParse({
      ...journey,
      milestones: [...journey.milestones, journey.milestones[0]],
    }).success,
  ).toBe(false)
  expect(() => resolveJourney(journey, [], '2027-01-02')).toThrow(
    'kubestronaut.milestones.ckad',
  )
  expect(() =>
    resolveJourney(journey, [ckad, { ...other, code: 'CKNE' }], '2027-01-02'),
  ).toThrow('Duplicate certification code')
  expect(() =>
    resolveJourney(
      {
        ...journey,
        milestones: journey.milestones.map((milestone) =>
          milestone.id === 'ckad'
            ? { ...milestone, title: ckad.title }
            : milestone,
        ),
      },
      [ckad],
      '2027-01-02',
    ),
  ).toThrow("earned record's title")
})

test('generates only earned routes and keeps other-provider qualifications out of the roadmap', () => {
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-certifications-'))
  try {
    for (const name of ['content', 'data', 'public']) {
      cpSync(join(root, name), join(directory, name), { recursive: true })
    }
    const original = join(directory, 'content/en/portfolio.json')
    const saveAwards = (certifications: unknown[]) =>
      writeFileSync(original, JSON.stringify({ ...portfolio, certifications }))
    const launch = loadContent(directory, '2027-01-02')
    expect(launch.routes).toHaveLength(aboutReview.expectedPageCount)
    expect(launch.routes).toContain('/certifications/ckad/')
    expect(launch.routes).not.toContain('/certifications/cka/')
    saveAwards([ckad, { ...other, verificationUrl }])
    const expanded = loadContent(directory, '2027-01-02')
    expect(expanded.routes).toHaveLength(launch.routes.length + 1)
    expect(expanded.certificationDetails[0]).toMatchObject({
      ...other,
      path: '/certifications/github-actions/',
      verificationUrl,
    })
    expect(
      expanded.certificationDetails[1]?.relatedProjects.map(({ slug }) => slug),
    ).toEqual(['local-pvc-exporter', 'kubewattch'])
    expect(
      selectPageMetadata(expanded).pages['/certifications/github-actions/']
        ?.title,
    ).toContain('GH-ACTIONS')
    expect(
      selectJourney(expanded.journey.awards, expanded.journey, '2027-01-02')
        .earned,
    ).toBe(1)
    expect(JSON.stringify(expanded.homepage)).not.toContain(ckad.preparation)
    expect(JSON.stringify(expanded.resume)).not.toContain(verificationUrl)
    const certificate = join(directory, 'public', ckad.certificatePath!)
    writeFileSync(certificate, 'Invalid PDF fixture')
    expect(() => loadContent(directory, '2027-01-02')).toThrow(
      'Invalid certification PDF: /documents/certifications/ckad.pdf',
    )
    rmSync(certificate)
    expect(() => loadContent(directory, '2027-01-02')).toThrow(
      'Missing portfolio asset: /documents/certifications/ckad.pdf',
    )
    cpSync(join(root, 'public', ckad.certificatePath!), certificate)
    const badge = join(directory, 'public', ckad.badgePath!)
    rmSync(badge)
    expect(() => loadContent(directory, '2027-01-02')).toThrow(
      'Missing portfolio asset: /images/certifications/ckad.svg',
    )
    saveAwards([])
    const empty = {
      ...journey,
      milestones: journey.milestones.map((milestone) =>
        milestone.id === 'ckad'
          ? {
              ...milestone,
              title: ckad.title,
              programUrl: ckad.programUrl,
            }
          : milestone,
      ),
    }
    writeFileSync(
      join(directory, 'content/en/kubestronaut.json'),
      JSON.stringify(empty),
    )
    const emptyCatalog = loadContent(directory, '2027-01-02')
    expect(emptyCatalog.certificationCards).toEqual([])
    expect(emptyCatalog.routes).toHaveLength(launch.routes.length - 1)
    expect(emptyCatalog.routes).toContain('/certifications/')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test.each([
  '<script/>',
  '<image href="https://example.com/image"/>',
  '<path d="M1 1" onclick="alert(1)"/>',
  '<path d="M1 1" style="fill:red"/>',
  '<path d="M1 1" fill="url(https://example.com/paint)"/>',
  '<foreignObject/>',
])('rejects nonlocal or executable SVG content %s', (body) => {
  expect(() =>
    validateCertificationMark(
      `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`,
      'fixture.svg',
    ),
  ).toThrow('Unsafe certification mark: fixture.svg')
})
