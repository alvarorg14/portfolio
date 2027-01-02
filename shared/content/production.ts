import type { PortfolioViews } from './views.ts'
import { certificationTitleWithoutCode } from './certifications.ts'
import type { EducationCatalog, ExperienceCatalog } from './background.ts'
import type { AboutPage } from './about.ts'
import {
  aboutPath,
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
} from './paths.ts'

export const socialImage = {
  path: '/images/social.png',
  width: 1200,
  height: 630,
  alt: 'Álvaro Rodríguez González, Platform Engineer, DevOps & AI, beside a four-layer platform illustration.',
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
  certificationCards,
  experience,
  education,
  about,
}: PortfolioViews & {
  about: Pick<AboutPage, 'description'>
  experience: ExperienceCatalog
  education: EducationCatalog
}) {
  const origin = identity.siteUrl
  const { profile, currentEmployer } = homepage
  const { displayName } = profile
  const description = `${displayName} builds internal developer platforms, automates software delivery and works on cloud and AI infrastructure at ${currentEmployer}.`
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
    [aboutPath]: {
      title: `About me — ${displayName}`,
      description: about.description,
    },
    [certificationCatalogPath]: {
      title: `Certifications — ${displayName}`,
      description: `Explore ${displayName}’s professional certifications and his progress toward CNCF Kubestronaut recognition.`,
    },
  }
  pages[experienceCatalogPath] = {
    title: `Professional experience — ${displayName}`,
    description: experience.intro,
  }
  pages[educationCatalogPath] = {
    title: `Education — ${displayName}`,
    description: education.intro,
  }
  for (const { roles } of experience.employers) {
    for (const role of roles) {
      pages[role.path] = {
        title: `${role.title} at ${role.employer} — ${displayName}`,
        description: role.summary,
      }
    }
  }
  for (const degree of education.degrees) {
    pages[degree.path] = {
      title: `${degree.title} · ${degree.issuer} — ${displayName}`,
      description: degree.summary,
    }
  }
  for (const certification of certificationCards) {
    const name = certificationTitleWithoutCode(certification)
    pages[certification.path] = {
      title: `${certification.code} — ${name} — ${displayName}`,
      description:
        certification.id === 'ckad'
          ? `How ${displayName} prepared for CKAD and applies Kubernetes application design, deployment and troubleshooting skills.`
          : `${displayName}’s ${name} certification from ${certification.issuer}.`,
    }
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
