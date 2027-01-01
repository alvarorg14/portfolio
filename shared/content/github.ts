import { z } from 'zod'
import type { Portfolio } from './schema.ts'

export const repositoryNames = [
  'alvarorg14/kubewattch',
  'alvarorg14/local-pvc-exporter',
  'alvarorg14/mowercare',
  'alvarorg14/openlicensd',
  'alvarorg14/reviewforge',
] as const
export const contributionRepository = 'BerriAI/litellm'
export const contributionNumber = 59927
export const contributionUrl = `https://github.com/${contributionRepository}/pull/${contributionNumber}`
export const repositoryUrl = (name: string) => `https://github.com/${name}`

export const githubDate = z.iso.datetime().refine((value) => {
  const date = new Date(value)
  return (
    Number.isFinite(date.valueOf()) &&
    date.toISOString().slice(0, 19) === value.slice(0, 19)
  )
})
const plainText = (limit: number) =>
  z
    .string()
    .min(1)
    .max(limit)
    .refine(
      (value) => value === value.trim() && !/[\p{Cc}\p{Cf}<>]/u.test(value),
    )

export const githubRelease = z.strictObject({
  tag: plainText(150),
  publishedAt: githubDate,
  url: z.string().max(800),
})

export const githubRepository = z
  .strictObject({
    fullName: z.enum(repositoryNames),
    url: z.string().max(100),
    stars: z.number().int().nonnegative(),
    primaryLanguage: plainText(80).nullable(),
    archived: z.boolean(),
    latestRelease: githubRelease.nullable(),
  })
  .superRefine((entry, context) => {
    const base = repositoryUrl(entry.fullName)
    if (entry.url !== base) {
      context.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'Unexpected repository URL',
      })
    }
    if (!entry.latestRelease) return
    const prefix = `${base}/releases/tag/`
    const { tag, url } = entry.latestRelease
    const rawTag = url.slice(prefix.length)
    let valid = false
    try {
      valid =
        url.startsWith(prefix) &&
        new URL(url).href === url &&
        !/[?#\\]/.test(rawTag) &&
        !rawTag
          .split('/')
          .some((part) => /^\.{1,2}$/.test(decodeURIComponent(part))) &&
        decodeURIComponent(rawTag) === tag
    } catch {
      // Invalid encoded tags fail validation.
    }
    if (!valid)
      context.addIssue({
        code: 'custom',
        path: ['latestRelease', 'url'],
        message: 'Unexpected release URL',
      })
  })

export const githubContribution = z.strictObject({
  fullName: z.literal(contributionRepository),
  number: z.literal(contributionNumber),
  url: z.literal(contributionUrl),
  mergedAt: githubDate,
  mergeCommitSha: z.string().regex(/^[0-9a-f]{40}$/),
})

export const githubSnapshot = z.strictObject({
  schemaVersion: z.literal(1),
  snapshotAt: githubDate,
  repositories: z
    .array(githubRepository)
    .refine(
      (entries) =>
        entries.map(({ fullName }) => fullName).join(',') ===
        repositoryNames.join(','),
      'Expected the five approved repositories in canonical order',
    ),
  contribution: githubContribution,
})

export type GithubSnapshot = z.infer<typeof githubSnapshot>
export type GithubRepository = z.infer<typeof githubRepository>

export function validateEditorialSnapshot(
  snapshot: GithubSnapshot,
  portfolio: Portfolio,
) {
  const repositories = portfolio.projects
    .flatMap(({ source }) => (source.kind === 'repo' ? [source.url] : []))
    .sort()
  if (repositories.join(',') !== repositoryNames.map(repositoryUrl).join(',')) {
    throw new Error(
      'GitHub repository identities differ from the editorial manifest.',
    )
  }
  const contribution = portfolio.contributions.find(
    ({ pullRequestUrl }) => pullRequestUrl === contributionUrl,
  )
  if (
    contribution?.mergeCommitUrl !==
    `${repositoryUrl(contributionRepository)}/commit/${snapshot.contribution.mergeCommitSha}`
  ) {
    throw new Error(
      'GitHub contribution differs from the editorial merge record.',
    )
  }
  for (const repository of snapshot.repositories) {
    const project = portfolio.projects.find(
      ({ source }) => source.url === repository.url,
    )
    if (
      repository.archived &&
      project?.status &&
      project.status !== 'archived'
    ) {
      throw new Error(
        `Archived GitHub repository conflicts with project status: ${repository.fullName}.`,
      )
    }
  }
  return snapshot
}
