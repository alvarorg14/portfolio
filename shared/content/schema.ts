import { z } from 'zod'
import { layerOrder } from './layers.ts'

const text = z.string().trim().min(1)
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const displayOrder = z.number().int().positive()
const highlights = z.array(text).min(1)
const technologies = z.array(text).min(1)
const projectSlugs = z.array(slug).optional()

const approvedHosts = new Set([
  'alvarorg.com',
  'github.com',
  'www.linkedin.com',
  'www.credly.com',
  'www.cncf.io',
  'training.linuxfoundation.org',
  'www.unir.net',
  'www.uniovi.es',
])

export const publicUrl = z.url().refine((value) => {
  if (
    !value.startsWith('https://') ||
    /[\s\\]|(?:^|\/)\.{1,2}(?:\/|$)|%(?:2e|2f|5c)/i.test(value)
  )
    return false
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

export const calendarDateSchema = z.iso
  .date()
  .refine(
    (value) => /^[1-9]\d{3}-/.test(value),
    'Use a real calendar day in YYYY-MM-DD format.',
  )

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
  headline: z.tuple([text, text]),
  introduction: text,
  currentRoleIntro: text,
  currentRoleId: slug,
  links: z.strictObject({
    github: githubUrl(/^\/[\w.-]+\/?$/),
    linkedin: publicUrl.refine(
      (value) => /^https:\/\/www\.linkedin\.com\/in\/[\w-]+\/$/.test(value),
      'Use a public LinkedIn profile.',
    ),
    portfolio: z.literal('https://alvarorg.com/'),
  }),
  about: z.array(text).min(1),
  avatarPath: imagePath,
  languages: z.array(
    z.strictObject({ name: text, proficiency: text.optional() }),
  ),
})

const experienceShape = {
  id: slug,
  employerId: slug,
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

const verificationUrl = publicUrl.refine(
  (value) =>
    /^https:\/\/www\.credly\.com\/badges\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/public_url$/.test(
      value,
    ),
  'Use the confirmed public Credly credential URL.',
)

export const certificationSchema = z
  .strictObject({
    id: slug,
    issuer: text,
    title: text,
    issued: editorialDateSchema,
    code: text.regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
    programUrl: publicUrl,
    verificationUrl: verificationUrl.optional(),
    certificatePath: z
      .string()
      .regex(/^\/documents\/certifications\/[a-z0-9]+(?:-[a-z0-9]+)*\.pdf$/)
      .optional(),
    badgePath: z
      .string()
      .regex(/^\/images\/certifications\/[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/)
      .optional(),
    summary: text.optional(),
    topics: highlights.optional(),
    application: text.optional(),
    preparation: text.optional(),
    projectSlugs: z
      .array(slug)
      .min(1)
      .refine(hasUniqueValues, 'Project links must be unique.')
      .optional(),
    validFrom: calendarDateSchema.optional(),
    validThrough: calendarDateSchema.optional(),
  })
  .superRefine(({ issued, validFrom, validThrough }, ctx) => {
    for (const [field, day] of [
      ['validFrom', validFrom],
      ['validThrough', validThrough],
    ] as const) {
      if (day && day.slice(0, issued.length) < issued) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: 'Validity cannot precede the award.',
        })
      }
    }
    if (validFrom && validThrough && validFrom > validThrough) {
      ctx.addIssue({
        code: 'custom',
        path: ['validThrough'],
        message: 'Validity ends before it starts.',
      })
    }
  })

export const journeySchema = z
  .strictObject({
    title: text,
    programUrl: publicUrl,
    requirementsUrl: publicUrl,
    requirementsReviewedOn: calendarDateSchema,
    studyFocus: slug.optional(),
    milestones: z
      .array(
        z.strictObject({
          id: slug,
          title: text.optional(),
          programUrl: publicUrl.optional(),
          focus: text,
        }),
      )
      .min(1),
    requirements: z
      .array(
        z.strictObject({
          effectiveFrom: calendarDateSchema.optional(),
          ids: z
            .array(slug)
            .min(1)
            .refine(
              hasUniqueValues,
              'Requirements must contain unique milestone IDs.',
            ),
        }),
      )
      .min(1),
  })
  .superRefine(({ milestones, requirements, studyFocus }, ctx) => {
    const known = new Set(milestones.map(({ id }) => id))
    if (known.size !== milestones.length)
      ctx.addIssue({
        code: 'custom',
        path: ['milestones'],
        message: 'Milestone IDs must be unique.',
      })
    if (studyFocus && !known.has(studyFocus))
      ctx.addIssue({
        code: 'custom',
        path: ['studyFocus'],
        message: `Unknown milestone: ${studyFocus}.`,
      })
    requirements.forEach(({ effectiveFrom, ids }, index) => {
      const previous = requirements[index - 1]?.effectiveFrom
      if (
        index === 0
          ? effectiveFrom !== undefined
          : !effectiveFrom || (previous && effectiveFrom <= previous)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['requirements', index, 'effectiveFrom'],
          message:
            'Start with one undated default rule, followed by strictly increasing effective dates.',
        })
      ids.forEach((id, position) => {
        if (!known.has(id))
          ctx.addIssue({
            code: 'custom',
            path: ['requirements', index, 'ids', position],
            message: `Unknown milestone: ${id}.`,
          })
      })
    })
    const requiredIds = new Set(requirements.flatMap(({ ids }) => ids))
    milestones.forEach(({ id }, index) => {
      if (!requiredIds.has(id))
        ctx.addIssue({
          code: 'custom',
          path: ['milestones', index, 'id'],
          message: `Milestone ${id} must appear in a requirement set.`,
        })
    })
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
    status: z
      .enum(['active', 'early-stage', 'archived', 'demonstration'])
      .optional(),
    caseStudyPath: z.string(),
  })
  .refine(({ slug, illustrationKey }) => slug === illustrationKey, {
    path: ['illustrationKey'],
    message: 'The artwork key must match the project slug.',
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

export const homepageCopySchema = z.strictObject({
  currentRoleTitle: text,
  backendHighlights: highlights,
})

export const projectManifestSchema = z
  .array(projectSchema)
  .length(6)
  .superRefine((projects, ctx) => {
    if (!hasUniqueValues(projects.map((project) => project.slug))) {
      ctx.addIssue({ code: 'custom', message: 'Project slugs must be unique.' })
    }

    if (!hasUniqueValues(projects.map((project) => project.illustrationKey))) {
      ctx.addIssue({ code: 'custom', message: 'Artwork keys must be unique.' })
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
    employers: z.record(slug, text),
    experience: z.array(experienceRoleSchema).min(1),
    education: z.array(educationSchema),
    certifications: z.array(certificationSchema),
    skills: z.array(skillGroupSchema),
    contributions: z.array(contributionSchema).default(() => []),
    projects: projectManifestSchema,
  })
  .superRefine((portfolio, ctx) => {
    if (
      !findCurrentRole(portfolio.experience, portfolio.profile.currentRoleId)
    ) {
      ctx.addIssue(currentRoleIssue)
    }

    portfolio.experience.forEach(({ employerId }, index) => {
      if (!Object.hasOwn(portfolio.employers, employerId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['experience', index, 'employerId'],
          message: `Unknown employer: ${employerId}.`,
        })
      }
    })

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
    if (!hasUniqueValues(portfolio.certifications.map(({ code }) => code))) {
      ctx.addIssue({
        code: 'custom',
        path: ['certifications'],
        message: 'Certification codes must be unique.',
      })
    }
    for (const collection of [
      'experience',
      'education',
      'certifications',
    ] as const) {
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
export type Journey = z.infer<typeof journeySchema>
export type SkillGroup = z.infer<typeof skillGroupSchema>
export type Contribution = z.infer<typeof contributionSchema>
export type Project = z.infer<typeof projectSchema>
export type CaseStudy = z.infer<typeof caseStudySchema>
export type Portfolio = z.infer<typeof portfolioSchema>
export type HomepageCopy = z.infer<typeof homepageCopySchema>

export const layerMarker = z.enum(layerOrder)
export type LayerMarker = z.infer<typeof layerMarker>

export const layerCopySchema = z
  .array(
    z.strictObject({
      marker: layerMarker,
      title: text,
      shortTitle: text.optional(),
      narrative: text,
      technologies,
      action: text,
      destination: z.discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('project'), slug }),
        z.strictObject({ kind: z.literal('contribution'), id: slug }),
        z.strictObject({
          kind: z.literal('section'),
          id: z.literal('experience'),
        }),
      ]),
    }),
  )
  .length(layerOrder.length)
  .superRefine((layers, context) => {
    if (
      new Set(layers.map(({ marker }) => marker)).size !== layerOrder.length
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Layer markers must be unique.',
      })
    }
  })

export type LayerCopy = z.infer<typeof layerCopySchema>
