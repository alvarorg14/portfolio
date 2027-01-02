export const fixedPages = ['/', '/projects/', '/resume/'] as const

export function projectPath(slug: string): `/projects/${string}/` {
  return `/projects/${slug}/`
}

export const homeAnchors = [
  'home',
  'main-content',
  'hero-heading',
  'projects',
  'projects-heading',
  'experience',
  'experience-heading',
  'education',
  'education-heading',
  'about',
  'about-heading',
  'contact',
] as const

export const contributionAnchors = [
  'open-source',
  'open-source-heading',
] as const
