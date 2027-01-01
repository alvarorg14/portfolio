import type { CaseStudy, HomepageCopy, Portfolio, Project } from './schema.ts'
import { projectPath } from './paths.ts'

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
    identity: {
      displayName: profile.displayName,
      siteUrl: profile.links.portfolio,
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
      certifications,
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
      certifications,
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
export type ProjectDetail = ProjectCard & {
  source: Project['source']
  status?: Project['status']
  article: CompiledStudy
  next: Pick<ProjectCard, 'path' | 'title'>
}
