export const aboutPath = '/about/'
export const experienceCatalogPath = '/experience/'
export const educationCatalogPath = '/education/'
export const certificationCatalogPath = '/certifications/'
export const journeyPath = '/certifications/#kubestronaut'

export const fixedPages = [
  '/',
  '/projects/',
  '/resume/',
  certificationCatalogPath,
  experienceCatalogPath,
  educationCatalogPath,
  aboutPath,
] as const

export function certificationPath(id: string): `/certifications/${string}/` {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error(`Invalid certification ID: ${id}`)
  return `/certifications/${id}/`
}

export function rolePath(id: string): `/experience/${string}/` {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error(`Invalid role ID: ${id}`)
  return `${experienceCatalogPath}${id}/`
}

export function degreePath(id: string): `/education/${string}/` {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error(`Invalid degree ID: ${id}`)
  return `${educationCatalogPath}${id}/`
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
