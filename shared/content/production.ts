import type { PortfolioViews } from './views.ts'

export const socialImage = {
  path: '/images/social.png',
  width: 1200,
  height: 630,
  alt: 'Álvaro Rodríguez González, Platform Engineer, DevOps & AI, beside a three-layer platform illustration.',
}

export const errorContent = {
  title: 'Page not found',
  description:
    'The page you’re looking for may have moved. You can return home or explore my projects.',
}

export function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export type PageMetadata = {
  title: string
  description: string
  structuredData?: {
    '@type': 'Person' | 'SoftwareSourceCode' | 'Thesis'
    '@id': string
    name: string
    description: string
    url: string
    image?: string
    jobTitle?: string
    sameAs?: string[]
    codeRepository?: string
    author?: { '@type': 'Person'; '@id': string; name: string }
  }
}

export function selectPageMetadata({
  identity,
  homepage,
  previews,
}: PortfolioViews) {
  const origin = identity.siteUrl
  const { profile, currentEmployer } = homepage
  const { displayName } = profile
  const description = `${displayName} is a platform engineer building Kubernetes platforms, automating software delivery and working on AI infrastructure at ${currentEmployer}.`
  const person = {
    '@type': 'Person',
    '@id': new URL('#person', origin).href,
    name: displayName,
  } as const
  const pages: Record<string, PageMetadata> = {
    '/': {
      title: `${displayName} — ${profile.headline.join(', ')}`,
      description,
      structuredData: {
        ...person,
        description,
        jobTitle: profile.headline[0],
        url: origin,
        image: new URL(profile.avatarPath, origin).href,
        sameAs: [profile.links.github, profile.links.linkedin],
      },
    },
    '/projects/': {
      title: `Projects — ${displayName}`,
      description: `Engineering projects by ${displayName} covering Kubernetes, GitOps, observability and software development.`,
    },
    '/resume/': {
      title: `Résumé — ${displayName}`,
      description: `Professional experience, education, skills and open-source work by ${displayName}.`,
    },
  }
  for (const project of previews) {
    const url = new URL(project.path, origin).href
    pages[project.path] = {
      title: `${project.title} — ${displayName}`,
      description: project.summary,
      structuredData: {
        '@type':
          project.source.kind === 'repo' ? 'SoftwareSourceCode' : 'Thesis',
        '@id': new URL('#work', url).href,
        name: project.title,
        description: project.summary,
        url,
        author: person,
        ...(project.source.kind === 'repo'
          ? { codeRepository: project.source.url }
          : {}),
      },
    }
  }
  return { origin, pages }
}
