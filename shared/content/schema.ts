import { z } from 'zod'

const text = z.string().trim().min(1)
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const displayOrder = z.number().int().positive()
const highlights = z.array(text).min(1)
const technologies = z.array(text).min(1)
const projectSlugs = z.array(slug).optional()

const approvedHosts = new Set([
  'github.com',
  'www.linkedin.com',
  'www.credly.com',
  'www.cncf.io',
  'training.linuxfoundation.org',
  'www.unir.net',
  'www.uniovi.es',
])

const publicUrl = z.url().refine((value) => {
  const url = URL.parse(value)
  return (
    url !== null &&
    url.protocol === 'https:' &&
    approvedHosts.has(url.hostname) &&
    !url.username &&
    !url.password &&
    !url.port
  )
}, 'Use an approved public HTTPS destination without credentials or a port.')

const link = z.strictObject({
  label: text,
  url: publicUrl,
})

const githubUrl = (path: RegExp) =>
  publicUrl.refine((value) => {
    const url = URL.parse(value)
    return (
      url?.hostname === 'github.com' &&
      path.test(url.pathname) &&
      !url.search &&
      !url.hash
    )
  }, 'Use a canonical GitHub URL for this source.')

const imagePath = z
  .string()
  .regex(/^\/images\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:avif|webp|png|jpe?g)$/)

// A year-only date preserves the stated precision for display and validation.
export const editorialDateSchema = z
  .string()
  .regex(/^[1-9]\d{3}(?:-(?:0[1-9]|1[0-2]))?$/)

const period = {
  start: editorialDateSchema,
  end: editorialDateSchema.nullable(),
}

function orderedDates({ start, end }: { start: string; end: string | null }) {
  if (end === null) return true
  const earliestStart = start.length === 4 ? `${start}-01` : start
  const latestEnd = end.length === 4 ? `${end}-12` : end
  return earliestStart <= latestEnd
}

export const profileSchema = z.strictObject({
  displayName: text,
  location: text,
  headline: text,
  currentRoleId: slug,
  links: z.array(link).min(1),
  about: z.array(text).min(1),
  avatarPath: imagePath,
  languages: z.array(
    z.strictObject({ name: text, proficiency: text.optional() }),
  ),
})

const experienceShape = {
  id: slug,
  employer: text,
  title: text,
  ...period,
  highlights,
}

const orderedDateIssue = {
  path: ['end'],
  message: 'End date precedes the start date.',
}

export const experienceRoleSchema = z
  .strictObject({
    ...experienceShape,
    technologies,
    projectSlugs,
  })
  .refine(orderedDates, orderedDateIssue)

export const educationSchema = z
  .strictObject({
    id: slug,
    issuer: text,
    title: text,
    ...period,
    summary: text.optional(),
    projectSlugs,
    url: publicUrl.optional(),
  })
  .refine(orderedDates, orderedDateIssue)

export const certificationSchema = z.strictObject({
  id: slug,
  issuer: text,
  title: text,
  issued: editorialDateSchema,
  verificationUrl: publicUrl.optional(),
})

export const skillGroupSchema = z.strictObject({
  id: slug,
  label: text,
  technologies,
})

export const contributionSchema = z.strictObject({
  id: slug,
  title: text,
  summary: text,
  attribution: z.enum(['author', 'co-author']),
  pullRequestUrl: githubUrl(/^\/[\w.-]+\/[\w.-]+\/pull\/[1-9]\d*\/?$/),
  mergeCommitUrl: githubUrl(
    /^\/[\w.-]+\/[\w.-]+\/commit\/[a-f0-9]{40}\/?$/,
  ).optional(),
})

const projectSourceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('repo'),
    url: githubUrl(/^\/[\w.-]+\/[\w.-]+\/?$/),
  }),
  z.strictObject({
    kind: z.literal('org'),
    url: githubUrl(/^\/[\w.-]+\/?$/),
  }),
])

const illustrationKey = z.enum([
  'local-pvc-exporter',
  'openlicensd',
  'multicloud-gitops',
  'kubewattch',
  'reviewforge',
  'mowercare',
])

const projectShape = {
  slug,
  title: text,
  summary: text,
  technologies,
  featuredRank: displayOrder.max(3).optional(),
  illustrationKey,
  source: projectSourceSchema,
}

export const projectSchema = z
  .strictObject({
    ...projectShape,
    category: text,
    displayOrder,
    status: z.enum(['active', 'early-stage', 'archived', 'demonstration']),
    caseStudyPath: z.string(),
  })
  .refine(
    (project) => project.caseStudyPath === `projects/${project.slug}.md`,
    {
      path: ['caseStudyPath'],
      message: 'Use projects/<slug>.md relative to the locale directory.',
    },
  )

function hasUniqueValues<T>(values: readonly T[]) {
  return new Set(values).size === values.length
}

function findCurrentRole<T extends { id: string; end: string | null }>(
  experience: readonly T[],
  currentRoleId: string,
) {
  const currentRoles = experience.filter((role) => role.end === null)
  const [currentRole] = currentRoles
  if (currentRoles.length === 1 && currentRole?.id === currentRoleId) {
    return currentRole
  }
}

const currentRoleIssue = {
  code: 'custom' as const,
  path: ['profile', 'currentRoleId'],
  message: 'Reference the sole open-ended experience role.',
}

const homepageProjectSchema = z
  .strictObject({
    ...projectShape,
    featuredRank: displayOrder.max(3),
    illustrationKey: illustrationKey.extract([
      'local-pvc-exporter',
      'openlicensd',
      'multicloud-gitops',
    ]),
  })
  .refine(({ slug, illustrationKey }) => slug === illustrationKey, {
    path: ['illustrationKey'],
    message: 'The artwork key must match the project slug.',
  })

export const homepageSchema = z
  .strictObject({
    profile: profileSchema
      .omit({ languages: true, links: true, headline: true })
      .extend({
        headline: z.tuple([text, text]),
        introduction: text,
        currentRoleIntro: text,
        links: z.strictObject({
          github: githubUrl(/^\/[\w.-]+\/?$/),
          linkedin: publicUrl.refine(
            (value) => URL.parse(value)?.hostname === 'www.linkedin.com',
            'Use a public LinkedIn profile.',
          ),
          repositories: publicUrl.refine((value) => {
            const url = URL.parse(value)
            return (
              url?.hostname === 'github.com' &&
              /^\/[\w.-]+\/?$/.test(url.pathname) &&
              url.search === '?tab=repositories' &&
              !url.hash
            )
          }, 'Use a GitHub repositories tab.'),
        }),
      }),
    experience: z
      .array(
        z.strictObject(experienceShape).refine(orderedDates, orderedDateIssue),
      )
      .min(1),
    education: z.array(educationSchema),
    certifications: z.array(certificationSchema),
    projects: z.array(homepageProjectSchema).length(3),
  })
  .transform((homepage, ctx) => {
    const { projects, profile, experience, education, certifications } =
      homepage
    const currentRole = findCurrentRole(experience, profile.currentRoleId)
    if (!currentRole) {
      ctx.addIssue(currentRoleIssue)
    }

    if (!hasUniqueValues(projects.map(({ featuredRank }) => featuredRank))) {
      ctx.addIssue({
        code: 'custom',
        path: ['projects'],
        message: 'Feature three projects with distinct ranks 1–3.',
      })
    }
    if (!hasUniqueValues(projects.map(({ slug }) => slug))) {
      ctx.addIssue({
        code: 'custom',
        path: ['projects'],
        message: 'Project slugs must be unique.',
      })
    }
    for (const [collection, entries] of Object.entries({
      experience,
      education,
      certifications,
    })) {
      if (!hasUniqueValues(entries.map(({ id }) => id))) {
        ctx.addIssue({
          code: 'custom',
          path: [collection],
          message: 'Entry IDs must be unique.',
        })
      }
    }

    const projectsBySlug = new Map(
      projects.map((project) => [project.slug, project]),
    )
    const educationWithProjects = education.map((entry, index) => {
      const relatedProjects = (entry.projectSlugs ?? []).flatMap(
        (slug, position) => {
          const project = projectsBySlug.get(slug)
          if (project) return [project]
          ctx.addIssue({
            code: 'custom',
            path: ['education', index, 'projectSlugs', position],
            message: `Unknown project slug: ${slug}.`,
          })
          return []
        },
      )
      return { ...entry, relatedProjects }
    })

    if (!currentRole) return z.NEVER
    return {
      profile,
      currentEmployer: currentRole.employer,
      experience,
      education: educationWithProjects,
      certifications,
      projects: projects.toSorted((a, b) => a.featuredRank - b.featuredRank),
    }
  })

export const projectManifestSchema = z
  .array(projectSchema)
  .length(6)
  .superRefine((projects, ctx) => {
    if (!hasUniqueValues(projects.map((project) => project.slug))) {
      ctx.addIssue({ code: 'custom', message: 'Project slugs must be unique.' })
    }

    if (!hasUniqueValues(projects.map((project) => project.displayOrder))) {
      ctx.addIssue({
        code: 'custom',
        message: 'Project display orders must be unique.',
      })
    }

    const ranks = projects.flatMap(({ featuredRank }) =>
      featuredRank === undefined ? [] : [featuredRank],
    )
    if (ranks.length !== 3 || !hasUniqueValues(ranks)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Feature three projects with distinct ranks 1–3.',
      })
    }
  })

// The case-study loader will validate these sections after extracting them from local Markdown.
export const caseStudySchema = z.strictObject({
  overview: text,
  problem: text,
  role: text,
  solution: text,
  decision: text,
  tradeOff: text,
  limitations: text,
  evidence: z.array(link).min(1),
})

export const portfolioSchema = z
  .strictObject({
    profile: profileSchema,
    experience: z.array(experienceRoleSchema).min(1),
    education: z.array(educationSchema),
    certifications: z.array(certificationSchema),
    skills: z.array(skillGroupSchema),
    contributions: z.array(contributionSchema),
    projects: projectManifestSchema,
  })
  .superRefine((portfolio, ctx) => {
    if (
      !findCurrentRole(portfolio.experience, portfolio.profile.currentRoleId)
    ) {
      ctx.addIssue(currentRoleIssue)
    }

    const collections = [
      'experience',
      'education',
      'certifications',
      'skills',
      'contributions',
    ] as const
    for (const collection of collections) {
      const entries = portfolio[collection]
      if (!hasUniqueValues(entries.map(({ id }) => id))) {
        ctx.addIssue({
          code: 'custom',
          path: [collection],
          message: 'Entry IDs must be unique.',
        })
      }
    }

    const knownProjects = new Set(
      portfolio.projects.map((project) => project.slug),
    )
    for (const collection of ['experience', 'education'] as const) {
      portfolio[collection].forEach((entry, index) => {
        entry.projectSlugs?.forEach((reference, position) => {
          if (!knownProjects.has(reference)) {
            ctx.addIssue({
              code: 'custom',
              path: [collection, index, 'projectSlugs', position],
              message: `Unknown project slug: ${reference}.`,
            })
          }
        })
      })
    }
  })

export type EditorialDate = z.infer<typeof editorialDateSchema>
export type Profile = z.infer<typeof profileSchema>
export type ExperienceRole = z.infer<typeof experienceRoleSchema>
export type Education = z.infer<typeof educationSchema>
export type Certification = z.infer<typeof certificationSchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type Contribution = z.infer<typeof contributionSchema>
export type Project = z.infer<typeof projectSchema>
export type CaseStudy = z.infer<typeof caseStudySchema>
export type Portfolio = z.infer<typeof portfolioSchema>
export type Homepage = z.infer<typeof homepageSchema>
export type HomepageProject = z.infer<typeof homepageProjectSchema>
