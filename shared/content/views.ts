import type { GithubRepository } from './github.ts'
import { layerOrder } from './layers.ts'
import type {
  CaseStudy,
  Certification,
  Contribution,
  HomepageCopy,
  LayerCopy,
  Portfolio,
  Project,
} from './schema.ts'
import { certificationPath, projectPath } from './paths.ts'
import type { JourneyData } from './certifications.ts'

export type CertificationLink = Pick<
  Certification,
  'id' | 'title' | 'code' | 'issuer' | 'issued'
> & {
  path: ReturnType<typeof certificationPath>
}
export type CertificationMarkView = CertificationLink &
  Pick<Certification, 'badgePath' | 'validFrom' | 'validThrough'>
export type CertificationCard = CertificationMarkView &
  Pick<
    Certification,
    'programUrl' | 'verificationUrl' | 'certificatePath' | 'summary'
  >
export type CertificationDetail = CertificationCard &
  Pick<Certification, 'topics' | 'application' | 'preparation'> & {
    relatedProjects: Pick<ProjectCard, 'slug' | 'title' | 'path'>[]
  }
export type CertificationJourney = JourneyData & { buildDate: string }

export type ProjectCard = Pick<
  Project,
  | 'slug'
  | 'title'
  | 'summary'
  | 'technologies'
  | 'featuredRank'
  | 'illustrationKey'
> & { path: ReturnType<typeof projectPath> }

function projectCard(project: Project): ProjectCard {
  const { slug, title, summary, technologies, featuredRank, illustrationKey } =
    project
  return {
    slug,
    title,
    summary,
    technologies,
    featuredRank,
    illustrationKey,
    path: projectPath(slug),
  }
}

export function selectPortfolio(portfolio: Portfolio, copy: HomepageCopy) {
  const {
    profile,
    employers,
    projects,
    education,
    certifications,
    contributions,
    skills,
  } = portfolio
  const experience = portfolio.experience.map((role) => ({
    ...role,
    employer: employers[role.employerId]!,
  }))
  const sortedProjects = projects.toSorted(
    (a, b) =>
      (a.featuredRank ?? Infinity) - (b.featuredRank ?? Infinity) ||
      a.displayOrder - b.displayOrder,
  )
  const cards = sortedProjects.map(projectCard)
  const cardsBySlug = new Map(cards.map((card) => [card.slug, card]))
  const credentials = certifications
    .toSorted(
      (a, b) => b.issued.localeCompare(a.issued) || a.id.localeCompare(b.id),
    )
    .map(
      ({
        id,
        title,
        code,
        issuer,
        issued,
        badgePath,
        validFrom,
        validThrough,
      }) => ({
        link: { id, title, code, issuer, issued, path: certificationPath(id) },
        badgePath,
        validFrom,
        validThrough,
      }),
    )
  const certificationCards = credentials.map(
    ({ link, ...mark }): CertificationCard => {
      const { programUrl, verificationUrl, certificatePath, summary } =
        certifications.find(({ id }) => id === link.id)!
      return {
        ...link,
        ...mark,
        programUrl,
        verificationUrl,
        certificatePath,
        summary,
      }
    },
  )
  const certificationDetails = certificationCards.map(
    (card): CertificationDetail => {
      const { topics, application, preparation, projectSlugs } =
        certifications.find(({ id }) => id === card.id)!
      return {
        ...card,
        topics,
        application,
        preparation,
        relatedProjects: (projectSlugs ?? []).map((reference) => {
          const { slug, title, path } = cardsBySlug.get(reference)!
          return { slug, title, path }
        }),
      }
    },
  )
  const degrees = education.map((degree) => ({
    ...degree,
    relatedProjects: (degree.projectSlugs ?? []).map((slug) =>
      cardsBySlug.get(slug)!,
    ),
  }))

  const current = experience.find(({ id }) => id === profile.currentRoleId)!
  const backend = experience.find(({ id }) => id === 'empathy-backend')
  const associate = experience.find(
    ({ id }) => id === 'empathy-associate-backend',
  )
  if (
    !backend ||
    !associate ||
    backend.employerId !== associate.employerId ||
    associate.start > backend.start
  ) {
    throw new Error(
      'experience: the homepage backend group requires the two ordered Empathy roles at the same employer.',
    )
  }

  return {
    sortedProjects,
    certificationCards,
    certificationDetails,
    previews: sortedProjects.map((project, index): ProjectPreview => ({
      ...cards[index]!,
      source: project.source,
    })),
    identity: {
      displayName: profile.displayName,
      siteUrl: profile.links.portfolio,
      hasContributions: contributions.length > 0,
    },
    catalog: {
      cards,
      repositoriesUrl: `${profile.links.github.replace(/\/$/, '')}?tab=repositories`,
    },
    homepage: {
      profile,
      currentEmployer: current.employer,
      experience: experience
        .filter(({ id }) => id !== associate.id)
        .map((role) => {
          if (role.id === current.id)
            return { ...role, title: copy.currentRoleTitle }
          if (role.id === backend.id)
            return {
              ...role,
              start: associate.start,
              highlights: copy.backendHighlights,
            }
          return role
        }),
      education: degrees,
      certifications: credentials
        .slice(0, 3)
        .map<CertificationMarkView>(({ link, ...mark }) => ({
          ...link,
          ...mark,
        })),
      contributions,
      projects: cards.filter(({ featuredRank }) => featuredRank !== undefined),
    },
    resume: {
      profile: {
        displayName: profile.displayName,
        headline: profile.headline,
        location: profile.location,
        links: profile.links,
        languages: profile.languages,
      },
      currentEmployer: current.employer,
      introduction: profile.introduction,
      currentRoleIntro: profile.currentRoleIntro,
      experience,
      education: degrees,
      certifications: credentials.map(({ link }) => link),
      contributions,
      skills,
      projects: cards.filter(({ featuredRank }) => featuredRank !== undefined),
    },
  }
}

export function contributionAction(pullRequestUrl: string) {
  return `View PR #${new URL(pullRequestUrl).pathname.split('/').filter(Boolean).at(-1)}`
}

export const articleSections = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['role', 'My role'],
  ['solution', 'Solution'],
  ['decision', 'Decision'],
  ['tradeOff', 'Trade-off'],
  ['limitations', 'Limitations'],
] as const

export type ArticlePart = { text: string; href?: string }
export type ArticleSection = (typeof articleSections)[number][0]
export type CompiledStudy = {
  sections: Record<ArticleSection, ArticlePart[][]>
  evidence: CaseStudy['evidence']
}

export type PortfolioViews = ReturnType<typeof selectPortfolio>
export type Homepage = PortfolioViews['homepage']
export type Resume = PortfolioViews['resume']
export type ProjectPreview = ProjectCard & { source: Project['source'] }
export type ProjectDetail = ProjectPreview & {
  github?: Pick<GithubRepository, 'stars' | 'archived' | 'latestRelease'> & {
    snapshotAt: string
  }
  status?: Project['status']
  article: CompiledStudy
  next: Pick<ProjectCard, 'path' | 'title'>
}

export type Layer = Omit<LayerCopy[number], 'destination'> & {
  href: string
  contribution?: Contribution
}

export function selectLayers(copy: LayerCopy, views: PortfolioViews) {
  return copy
    .map<Layer>(({ destination, ...layer }) => {
      if (destination.kind === 'project') {
        const project = views.previews.find(
          ({ slug }) => slug === destination.slug,
        )
        if (!project)
          throw new Error(`layers: unknown project ${destination.slug}`)
        return { ...layer, href: project.path }
      }
      if (destination.kind === 'section')
        return { ...layer, href: `/#${destination.id}` }
      const contribution = views.homepage.contributions.find(
        ({ id }) => id === destination.id,
      )
      if (!contribution)
        throw new Error(`layers: unknown contribution ${destination.id}`)
      return { ...layer, href: '/#open-source', contribution }
    })
    .toSorted(
      (a, b) => layerOrder.indexOf(a.marker) - layerOrder.indexOf(b.marker),
    )
}

export type LayerLabel = Pick<
  Layer,
  'marker' | 'title' | 'shortTitle' | 'technologies'
>
