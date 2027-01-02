import { z } from 'zod'
import type { Portfolio } from './schema.ts'
import type {
  DegreeLink,
  PortfolioViews,
  ProjectCard,
  RoleLink,
} from './views.ts'

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const prose = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !/[<>]/u.test(value), 'Use plain text without markup.')
const narrative = z.strictObject({
  heading: prose,
  paragraphs: z.array(prose).min(1),
})
const detail = {
  id,
  summary: prose,
  overview: prose,
}
const roleCopy = z.strictObject({
  ...detail,
  work: z.array(prose).min(2).max(3),
  example: narrative,
  independentWork: z
    .array(z.strictObject({ slug: id, context: prose }))
    .refine(
      (work) => new Set(work.map(({ slug }) => slug)).size === work.length,
      'Independent project links must be unique.',
    )
    .optional(),
})
const degreeCopy = z.strictObject({
  ...detail,
  focusAreas: z.array(prose).min(1),
  capstone: narrative,
  takeaway: prose,
})

export const backgroundSchema = z.strictObject({
  experienceIntro: prose,
  educationIntro: prose,
  roles: z.array(roleCopy),
  degrees: z.array(degreeCopy),
})

type BackgroundCopy = z.infer<typeof backgroundSchema>
type Neighboring<T> = { newer?: T; older?: T }
type RelatedProject = Pick<ProjectCard, 'slug' | 'title' | 'path'>

export type RoleCard = RoleLink & { summary: string; current: boolean }
export type DegreeCard = DegreeLink & { summary: string }
export type RoleDetail = RoleCard &
  Pick<z.infer<typeof roleCopy>, 'work' | 'example' | 'overview'> & {
    technologies: string[]
    independentWork: (RelatedProject & { context: string })[]
    neighbors: Neighboring<RoleLink>
  }
export type DegreeDetail = DegreeCard &
  Pick<
    z.infer<typeof degreeCopy>,
    'focusAreas' | 'capstone' | 'overview' | 'takeaway'
  > & {
    relatedProjects: RelatedProject[]
    neighbors: Neighboring<DegreeLink>
  }
export type ExperienceCatalog = {
  intro: string
  employers: { id: string; employer: string; roles: RoleCard[] }[]
}
export type EducationCatalog = { intro: string; degrees: DegreeCard[] }

function copyById<T extends { id: string }>(
  entries: T[],
  records: readonly { id: string }[],
  family: string,
) {
  const known = new Set(records.map(({ id }) => id))
  const copy = new Map<string, T>()
  for (const entry of entries) {
    if (!known.has(entry.id))
      throw new Error(`background: unknown ${family} ID ${entry.id}`)
    if (copy.has(entry.id))
      throw new Error(`background: duplicate ${family} ID ${entry.id}`)
    copy.set(entry.id, entry)
  }
  for (const { id } of records) {
    if (!copy.has(id)) throw new Error(`background: missing ${family} ID ${id}`)
  }
  return copy
}

function neighbors<T>(entries: T[], index: number): Neighboring<T> {
  return { newer: entries[index - 1], older: entries[index + 1] }
}

export function selectBackground(
  copy: BackgroundCopy,
  portfolio: Portfolio,
  { backgroundLinks: { roles, degrees }, catalog }: PortfolioViews,
) {
  const roleText = copyById(copy.roles, roles, 'role')
  const degreeText = copyById(copy.degrees, degrees, 'degree')
  const projects = new Map(
    catalog.cards.map(({ slug, title, path }) => [slug, { slug, title, path }]),
  )
  const academicReferences = new Map<string, DegreeLink[]>()
  const experience: ExperienceCatalog = {
    intro: copy.experienceIntro,
    employers: [],
  }
  const education: EducationCatalog = {
    intro: copy.educationIntro,
    degrees: [],
  }

  const roleDetails = portfolio.experience.map((record, index): RoleDetail => {
    const link = roles[index]!
    const { summary, overview, work, example, independentWork } = roleText.get(
      record.id,
    )!
    const card = {
      ...link,
      summary,
      current: record.id === portfolio.profile.currentRoleId,
    }

    // Only adjacent stints belong to the same employer group.
    const group = experience.employers.at(-1)
    if (group?.id === record.employerId) group.roles.push(card)
    else
      experience.employers.push({
        id: record.employerId,
        employer: link.employer,
        roles: [card],
      })

    return {
      ...card,
      overview,
      work,
      example,
      technologies: record.technologies,
      independentWork: (independentWork ?? []).map(({ slug, context }) => {
        const project = projects.get(slug)
        if (!project)
          throw new Error(
            `background: unknown independent project ${slug} on ${record.id}`,
          )
        return { ...project, context }
      }),
      neighbors: neighbors(roles, index),
    }
  })
  const degreeDetails = portfolio.education.map(
    (record, index): DegreeDetail => {
      const link = degrees[index]!
      const { summary, overview, focusAreas, capstone, takeaway } =
        degreeText.get(record.id)!
      const card = { ...link, summary }
      education.degrees.push(card)
      return {
        ...card,
        overview,
        focusAreas,
        capstone,
        takeaway,
        relatedProjects: (record.projectSlugs ?? []).map((slug) => {
          const references = academicReferences.get(slug) ?? []
          references.push(link)
          academicReferences.set(slug, references)
          return projects.get(slug)!
        }),
        neighbors: neighbors(degrees, index),
      }
    },
  )
  return {
    experience,
    education,
    roleDetails,
    degreeDetails,
    academicReferences,
  }
}
