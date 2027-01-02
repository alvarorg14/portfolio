import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import {
  aboutPath,
  contributionAnchors,
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
  fixedPages,
  homeAnchors,
  projectPath,
} from '../shared/content/paths.ts'
import {
  homepageCopySchema,
  layerCopySchema,
  portfolioSchema,
} from '../shared/content/schema.ts'
import {
  articleSections,
  selectPortfolio,
  selectLayers,
  type ProjectDetail,
  type CertificationJourney,
} from '../shared/content/views.ts'
import {
  backgroundSchema,
  selectBackground,
} from '../shared/content/background.ts'
import { aboutSchema, selectAbout } from '../shared/content/about.ts'
import { utcDay } from '../shared/content/certifications.ts'
import {
  certificationTargets,
  resolveJourney,
  validateCertificationMark,
} from './certification-content.ts'
import { compileStudy } from './markdown.ts'
import { readSnapshot, snapshotPath } from './read-snapshot.ts'

export { snapshotPath }

export const root = fileURLToPath(new URL('../', import.meta.url))

export function loadContent(directory = root, buildDate = utcDay(new Date())) {
  const locale = join(directory, 'content/en')
  const read = (file: string) => readFileSync(join(locale, file), 'utf8')
  const portfolio = portfolioSchema.parse(JSON.parse(read('portfolio.json')))
  const about = selectAbout(
    aboutSchema.parse(JSON.parse(read('about.json'))),
    portfolio,
  )
  const copy = homepageCopySchema.parse(JSON.parse(read('homepage.json')))
  const snapshot = readSnapshot(directory, portfolio)
  const views = selectPortfolio(portfolio, copy)
  const { sortedProjects, catalog, certificationDetails } = views
  const { academicReferences, ...background } = selectBackground(
    backgroundSchema.parse(JSON.parse(read('background.json'))),
    portfolio,
    views,
  )
  const { roleDetails, degreeDetails } = background
  const journey: CertificationJourney = {
    ...resolveJourney(
      JSON.parse(read('kubestronaut.json')),
      portfolio.certifications,
      buildDate,
    ),
    buildDate,
  }
  const routes = [
    ...fixedPages,
    ...catalog.cards.map(({ path }) => path),
    ...certificationDetails.map(({ path }) => path),
    ...roleDetails.map(({ path }) => path),
    ...degreeDetails.map(({ path }) => path),
  ]
  const targets = new Map<string, ReadonlySet<string>>([
    [
      '/',
      new Set([
        ...homeAnchors,
        ...(views.identity.hasContributions ? contributionAnchors : []),
      ]),
    ],
    [
      '/projects/',
      new Set([
        'home',
        'main-content',
        ...catalog.cards.map(({ slug }) => `project-${slug}`),
      ]),
    ],
    ['/resume/', new Set(['home', 'main-content'])],
    ['/resume.pdf', new Set()],
    [
      certificationCatalogPath,
      new Set([
        'home',
        'main-content',
        'earned-certifications',
        'kubestronaut',
      ]),
    ],
    ...portfolio.certifications.map(certificationTargets),
    ...[
      aboutPath,
      experienceCatalogPath,
      educationCatalogPath,
      ...roleDetails.map(({ path }) => path),
      ...degreeDetails.map(({ path }) => path),
    ].map((path) => [path, new Set(['home', 'main-content'])] as const),
  ])
  const caseFiles = new Set(sortedProjects.map(({ slug }) => `${slug}.md`))
  const files = readdirSync(join(locale, 'projects'), { withFileTypes: true })
  for (const file of files) {
    if (!file.isFile() || !caseFiles.delete(file.name)) {
      throw new Error(`Unexpected case-study file: projects/${file.name}`)
    }
  }
  if (caseFiles.size)
    throw new Error(`Missing case-study files: ${[...caseFiles].join(', ')}`)

  const badgePaths = new Set(
    certificationDetails.flatMap(({ badgePath }) =>
      badgePath ? [badgePath] : [],
    ),
  )
  const certificatePaths = new Set(
    certificationDetails.flatMap(({ certificatePath }) =>
      certificatePath ? [certificatePath] : [],
    ),
  )
  const assets = [
    portfolio.profile.avatarPath,
    ...badgePaths,
    ...certificatePaths,
    ...sortedProjects.map(
      ({ illustrationKey }) => `/images/projects/${illustrationKey}.svg`,
    ),
  ]
  for (const asset of assets) {
    const filename = join(directory, 'public', asset)
    if (
      !statSync(filename, {
        throwIfNoEntry: false,
      })?.isFile()
    ) {
      throw new Error(`Missing portfolio asset: ${asset}`)
    }
    if (badgePaths.has(asset))
      validateCertificationMark(readFileSync(filename, 'utf8'), asset)
    if (
      certificatePaths.has(asset) &&
      readFileSync(filename).subarray(0, 5).toString() !== '%PDF-'
    ) {
      throw new Error(`Invalid certification PDF: ${asset}`)
    }
  }

  for (const { slug } of sortedProjects) {
    targets.set(
      projectPath(slug),
      new Set([
        'home',
        'main-content',
        'evidence',
        ...articleSections.map(([key]) =>
          key === 'tradeOff' ? 'trade-off' : key,
        ),
      ]),
    )
  }
  const details = sortedProjects.map((project, index): ProjectDetail => {
    const card = catalog.cards[index]!
    const { path, title } = catalog.cards[(index + 1) % catalog.cards.length]!
    const repository = snapshot.repositories.find(
      ({ url }) => url === project.source.url,
    )
    return {
      ...card,
      github: repository && {
        stars: repository.stars,
        archived: repository.archived,
        latestRelease: repository.latestRelease,
        snapshotAt: snapshot.snapshotAt,
      },
      source: project.source,
      status: project.status,
      article: compileStudy(
        read(project.caseStudyPath),
        project.caseStudyPath,
        targets,
      ),
      next: { path, title },
      academicDegrees: academicReferences.get(project.slug) ?? [],
    }
  })
  const layers = selectLayers(
    layerCopySchema.parse(JSON.parse(read('layers.json'))),
    views,
  )
  return { ...views, ...background, about, details, layers, journey, routes }
}
