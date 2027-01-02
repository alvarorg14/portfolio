import { z } from 'zod'
import type { Portfolio } from './schema.ts'

export const repositoryNames = [
  'alvarorg14/kubewattch',
  'alvarorg14/local-pvc-exporter',
  'alvarorg14/mowercare',
  'alvarorg14/openlicensd',
  'alvarorg14/reviewforge',
] as const
type ContributionIdentity = { fullName: string; number: number }
// Add owner-approved public PR identities here, in snapshot order.
export const approvedContributions: readonly ContributionIdentity[] = []
export const repositoryUrl = (name: string) => `https://github.com/${name}`
export const contributionPath = ({ fullName, number }: ContributionIdentity) =>
  `/repos/${fullName}/pulls/${number}`
const contributionUrl = ({ fullName, number }: ContributionIdentity) =>
  `${repositoryUrl(fullName)}/pull/${number}`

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

export const githubContribution = z
  .strictObject({
    fullName: z.string().regex(/^[\w-]+\/[\w.-]+$/),
    number: z.number().int().positive(),
    url: z.string(),
    mergedAt: githubDate,
    mergeCommitSha: z.string().regex(/^[0-9a-f]{40}$/),
  })
  .refine((entry) => entry.url === contributionUrl(entry), {
    path: ['url'],
    message: 'Unexpected contribution URL',
  })

export function githubSnapshotSchema(
  approved: readonly ContributionIdentity[],
) {
  const urls = approved.map(contributionUrl)
  return z.strictObject({
    schemaVersion: z.literal(2),
    snapshotAt: githubDate,
    repositories: z
      .array(githubRepository)
      .refine(
        (entries) =>
          entries.map(({ fullName }) => fullName).join(',') ===
          repositoryNames.join(','),
        'Expected the five approved repositories in canonical order',
      ),
    contributions: z
      .array(githubContribution)
      .refine(
        (entries) =>
          entries.length === urls.length &&
          new Set(urls).size === urls.length &&
          entries.every(({ url }, index) => url === urls[index]),
        'Expected unique approved contributions in canonical order',
      ),
  })
}

export const githubSnapshot = githubSnapshotSchema(approvedContributions)

export type GithubSnapshot = z.infer<typeof githubSnapshot>
export type GithubRepository = z.infer<typeof githubRepository>
export type GithubContribution = z.infer<typeof githubContribution>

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
  const editorialMerges = new Map(
    portfolio.contributions.map(({ pullRequestUrl, mergeCommitUrl }) => [
      pullRequestUrl,
      mergeCommitUrl,
    ]),
  )
  if (
    editorialMerges.size !== portfolio.contributions.length ||
    editorialMerges.size !== snapshot.contributions.length ||
    snapshot.contributions.some(
      ({ fullName, url, mergeCommitSha }) =>
        editorialMerges.get(url) !==
        `${repositoryUrl(fullName)}/commit/${mergeCommitSha}`,
    )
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
