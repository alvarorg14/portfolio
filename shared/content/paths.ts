export const certificationCatalogPath = '/certifications/'
export const journeyPath = '/certifications/#kubestronaut'

export const fixedPages = [
  '/',
  '/projects/',
  '/resume/',
  certificationCatalogPath,
] as const

export function certificationPath(id: string): `/certifications/${string}/` {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error(`Invalid certification ID: ${id}`)
  return `/certifications/${id}/`
}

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
  'certifications',
  'certifications-heading',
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
