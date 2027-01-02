import { createHash, randomUUID } from 'node:crypto'
import {
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import {
  approvedContributions,
  contributionPath,
  githubContribution,
  githubRepository,
  githubSnapshot,
  repositoryNames,
  validateEditorialSnapshot,
  type GithubContribution,
  type GithubRepository,
} from '../shared/content/github.ts'
import type { Portfolio } from '../shared/content/schema.ts'
import { githubClient, type GithubRequestOptions } from './github-request.ts'

import { parseSnapshot, snapshotPath } from './read-snapshot.ts'
const cachePath = '.cache/github-snapshot.json'
const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex')
const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n'

function record(input: unknown) {
  return z.looseObject({}).parse(input)
}

async function optionalRead(path: string) {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

async function atomicWrite(file: string, value: string) {
  await mkdir(dirname(file), { recursive: true })
  const temporary = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, value, { flag: 'wx' })
    await rename(temporary, file)
  } finally {
    await rm(temporary, { force: true })
  }
}

// Check existing ancestors as well as the lexical path, including during bootstrap.
async function safeCandidate(directory: string, output: string) {
  directory = resolve(directory)
  const within = (base: string, path: string) => {
    const child = relative(base, path)
    return child !== '..' && !child.startsWith('..' + sep) && !isAbsolute(child)
  }
  const file = resolve(directory, output)
  const served = ['public', '.output', 'dist', '.git'].map((path) =>
    resolve(directory, path),
  )
  const allowed = (path: string) =>
    within(directory, path) && !served.some((base) => within(base, path))
  if (!allowed(file))
    throw new Error(
      'Candidate must be inside the workspace, outside served and repository control files.',
    )
  for (
    let ancestor = file;
    ancestor !== directory;
    ancestor = dirname(ancestor)
  ) {
    try {
      if (!allowed(await realpath(ancestor)))
        throw new Error(
          'Candidate path resolves outside the allowed workspace.',
        )
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
  return file
}

export async function syncGithub({
  directory,
  portfolio,
  dryRun = false,
  output = snapshotPath,
  ...options
}: GithubRequestOptions & {
  directory: string
  portfolio: Portfolio
  dryRun?: boolean
  output?: string
}) {
  const destination = await safeCandidate(directory, output)
  const original = join(directory, snapshotPath)
  const previousBytes = await optionalRead(original)
  const previous =
    previousBytes === undefined
      ? undefined
      : parseSnapshot(previousBytes, portfolio)
  const cached =
    previousBytes && (await optionalRead(join(directory, cachePath)))
  const acceptedCache = z.looseObject({
    digest: z.string(),
    endpoints: z.record(
      z.string(),
      z.strictObject({
        etag: z.string().regex(/^(?:W\/)?"[\x21\x23-\x7e]{1,120}"$/),
      }),
    ),
  })
  let cache: GithubRequestOptions['cache']
  if (cached && previous && previousBytes) {
    try {
      const entry = acceptedCache.parse(JSON.parse(cached))
      if (entry.digest === digest(previousBytes)) {
        const accepted: Record<string, unknown> = {}
        for (const contribution of previous.contributions)
          accepted[contributionPath(contribution)] = contribution
        for (const { latestRelease, ...repository } of previous.repositories) {
          accepted[`/repos/${repository.fullName}`] = {
            ...repository,
            latestRelease: null,
          }
          if (latestRelease)
            accepted[`/repos/${repository.fullName}/releases/latest`] =
              latestRelease
        }
        cache = Object.fromEntries(
          Object.entries(entry.endpoints)
            .filter(([path]) => Object.hasOwn(accepted, path))
            .map(([path, { etag }]) => [path, { etag, value: accepted[path] }]),
        )
      }
    } catch {
      // This disposable cache is advisory. Re-fetch if it cannot be validated.
    }
  }
  const client = githubClient({ ...options, cache })
  const repositories: GithubRepository[] = []
  for (const name of repositoryNames) {
    const endpoint = `/repos/${name}`
    const normalizeRepository = (input: unknown) => {
      const value = record(input)
      if (
        value.full_name !== name ||
        value.private !== false ||
        value.visibility !== 'public'
      )
        throw new Error('Repository identity or visibility changed.')
      return githubRepository.parse({
        fullName: value.full_name,
        url: value.html_url,
        stars: value.stargazers_count,
        primaryLanguage: value.language,
        archived: value.archived,
        latestRelease: null,
      })
    }
    const repository = (await client.get(endpoint, normalizeRepository))!
    const normalizeRelease = (input: unknown) => {
      const value = record(input)
      if (value.draft !== false || value.prerelease !== false)
        throw new Error('Release is unpublished.')
      return githubRepository.parse({
        ...repository,
        latestRelease: {
          tag: value.tag_name,
          publishedAt: value.published_at,
          url: value.html_url,
        },
      }).latestRelease!
    }
    const releaseEndpoint = endpoint + '/releases/latest'
    let latestRelease = await client.get(
      releaseEndpoint,
      normalizeRelease,
      true,
    )
    if (
      !latestRelease &&
      previous?.repositories.find(({ fullName }) => fullName === name)
        ?.latestRelease
    ) {
      await client.get(endpoint, normalizeRepository, false, true)
      latestRelease = await client.get(
        releaseEndpoint,
        normalizeRelease,
        true,
        true,
      )
      if (!latestRelease)
        throw new Error(
          `GitHub previously published release missing for ${name}. Review required.`,
        )
    }
    repositories.push({ ...repository, latestRelease })
  }
  const contributions: GithubContribution[] = []
  for (const identity of approvedContributions) {
    const contribution = await client.get(
      contributionPath(identity),
      (input) => {
        const value = record(input)
        const repository = record(record(value.base).repo)
        if (
          repository.full_name !== identity.fullName ||
          repository.private !== false ||
          value.number !== identity.number ||
          value.merged !== true
        )
          throw new Error('Contribution identity or merge state changed.')
        return githubContribution.parse({
          fullName: repository.full_name,
          number: value.number,
          url: value.html_url,
          mergedAt: value.merged_at,
          mergeCommitSha: value.merge_commit_sha,
        })
      },
    )
    contributions.push(contribution!)
  }
  const checkedAt = new Date((options.now ?? Date.now)()).toISOString()
  const candidate = validateEditorialSnapshot(
    githubSnapshot.parse({
      schemaVersion: 2,
      snapshotAt: previous?.snapshotAt ?? checkedAt,
      repositories,
      contributions,
    }),
    portfolio,
  )
  const changed = !previous || serialize(previous) !== serialize(candidate)
  if (changed) candidate.snapshotAt = checkedAt
  const bytes = changed ? serialize(candidate) : previousBytes!
  if (!dryRun) {
    if (destination !== original || changed) {
      if ((await optionalRead(original)) !== previousBytes)
        throw new Error(
          'Snapshot changed during refresh. Re-run against its new base.',
        )
      await atomicWrite(destination, bytes)
    }
    if (destination === original) {
      const endpoints = Object.fromEntries(
        [...client.nextCache].map(([path, { etag }]) => [path, { etag }]),
      )
      await atomicWrite(
        join(directory, cachePath),
        serialize({ digest: digest(bytes), endpoints }),
      ).catch(() => undefined)
    }
  }
  return { changed, checkedAt, snapshotAt: candidate.snapshotAt }
}
