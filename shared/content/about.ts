import { z } from 'zod'
import { projectPath, rolePath } from './paths.ts'
import type { Portfolio } from './schema.ts'

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const prose = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !/[<>]/u.test(value), 'Use plain text without markup.')
const narrative = {
  heading: prose,
  paragraphs: z.array(prose).min(1),
}

export const aboutSchema = z.strictObject({
  description: prose,
  lead: prose,
  origin: z.strictObject(narrative),
  current: z.strictObject({ ...narrative, roleId: slug }),
  lab: z.strictObject({
    heading: prose,
    intro: prose,
    examples: z
      .array(z.strictObject({ slug, question: prose, text: prose }))
      .min(1)
      .refine(
        (examples) =>
          new Set(examples.map(({ slug }) => slug)).size === examples.length,
        'Project slugs must be unique.',
      ),
  }),
  closing: z.strictObject({ heading: prose, text: prose }),
})

export function selectAbout(
  copy: z.infer<typeof aboutSchema>,
  { profile, experience, employers, projects }: Portfolio,
) {
  const { displayName, location, avatarPath, links } = profile
  const { roleId, heading, paragraphs } = copy.current
  const role = experience.find(({ id }) => id === roleId)
  if (roleId !== profile.currentRoleId || !role || role.end !== null) {
    throw new Error(
      `about.current.roleId: ${roleId} must reference the open current role (${profile.currentRoleId}).`,
    )
  }
  const examples = copy.lab.examples.map(({ slug, question, text }) => {
    const project = projects.find((project) => project.slug === slug)
    if (
      !project ||
      project.source.kind !== 'repo' ||
      project.status === 'demonstration'
    ) {
      throw new Error(
        `about.lab.examples: ${slug} must reference a local project case study with a repository source.`,
      )
    }
    return { question, text, title: project.title, path: projectPath(slug) }
  })

  return {
    ...copy,
    profile: { displayName, location, avatarPath, links },
    current: {
      heading,
      paragraphs,
      employer: employers[role.employerId]!,
      path: rolePath(role.id),
    },
    lab: { ...copy.lab, examples },
  }
}

export type AboutPage = ReturnType<typeof selectAbout>
