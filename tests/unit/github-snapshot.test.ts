import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import acceptedSnapshot from '../../data/github.snapshot.json'
import editorial from '../../content/en/portfolio.json'
import { portfolioSchema } from '../../shared/content/schema.ts'
import {
  githubSnapshotSchema,
  validateEditorialSnapshot,
  repositoryNames,
  repositoryUrl,
} from '../../shared/content/github.ts'
import { syncGithub } from '../../scripts/github-snapshot.ts'
import { snapshotPath, parseSnapshot } from '../../scripts/read-snapshot.ts'
import { githubClient } from '../../scripts/github-request.ts'

const portfolio = portfolioSchema.parse(editorial)
const date = '2026-12-23T12:00:00Z'
const first = repositoryNames[0]
const releasePath = `/repos/${first}/releases/latest`
const firstPath = `/repos/${first}`
const retiredPath = '/repos/BerriAI/litellm/pulls/59927'
const cachePath = '.cache/github-snapshot.json'
const directories: string[] = []
const json = (value: unknown) =>
  Response.json(value, { headers: { etag: '"fixture"' } })
const repository = (name: string = first) => ({
  full_name: name,
  html_url: repositoryUrl(name),
  private: false,
  visibility: 'public',
  archived: false,
  language: 'Go',
  stargazers_count: 0,
  body: 'ignored',
})
const release = {
  draft: false,
  prerelease: false,
  tag_name: 'release/v1',
  published_at: date,
  html_url: `${repositoryUrl(first)}/releases/tag/release%2Fv1`,
}
const response = (url: string) => {
  const path = new URL(url).pathname
  if (path === releasePath) return json(release)
  if (path.endsWith('/releases/latest'))
    return new Response(null, { status: 404 })
  return json(repository(path.split('/').slice(2).join('/') as typeof first))
}
const mock = (handler = (url: string, _init?: RequestInit) => response(url)) =>
  vi.fn(async (url: string, init?: RequestInit) =>
    handler(url, init),
  ) as unknown as typeof fetch

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-github-'))
  directories.push(directory)
  return {
    directory,
    portfolio,
    fetch: mock(),
    wait: async () => {},
    now: () => Date.parse(date),
  }
}
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true })
})

test('normalizes the exact allowlist, validates encoded release tags and preserves unchanged bytes', async () => {
  const options = await fixture()
  expect((await syncGithub(options)).changed).toBe(true)
  const filename = join(options.directory, snapshotPath)
  const bytes = await readFile(filename, 'utf8')
  const snapshot = parseSnapshot(bytes, portfolio)
  expect(snapshot.schemaVersion).toBe(2)
  expect(snapshot.contributions).toEqual([])
  expect(vi.mocked(options.fetch).mock.calls.map(([url]) => url)).toEqual(
    repositoryNames.flatMap((name) => [
      `https://api.github.com/repos/${name}`,
      `https://api.github.com/repos/${name}/releases/latest`,
    ]),
  )
  expect(snapshot.repositories.map(({ fullName }) => fullName)).toEqual(
    repositoryNames,
  )
  expect(snapshot.repositories[0]!.latestRelease?.tag).toBe('release/v1')
  expect(snapshot.repositories[1]!.latestRelease).toBeNull()
  expect(bytes).not.toContain('ignored')
  const conditional = mock((url, init) =>
    new Headers(init?.headers).get('if-none-match') === '"fixture"'
      ? new Response(null, { status: 304 })
      : response(url),
  )
  expect(
    (
      await syncGithub({
        ...options,
        fetch: conditional,
        now: () => Date.parse(date) + 10_000,
      })
    ).changed,
  ).toBe(false)
  expect(await readFile(filename, 'utf8')).toBe(bytes)
  expect(conditional).toHaveBeenCalledTimes(10)
  const conditionalPaths = vi
    .mocked(conditional)
    .mock.calls.filter(
      ([, init]) =>
        new Headers(init?.headers).get('if-none-match') === '"fixture"',
    )
    .map(([url]) => new URL(String(url)).pathname)
  expect(conditionalPaths).toEqual([
    firstPath,
    releasePath,
    ...repositoryNames.slice(1).map((name) => `/repos/${name}`),
  ])
})

test('retries an unbound 304 once without a validator', async () => {
  const fetch = mock()
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 304 }))
  const client = githubClient({ fetch })
  expect(await client.get(firstPath, () => 'verified')).toBe('verified')
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(
    vi
      .mocked(fetch)
      .mock.calls.every(
        ([, init]) => !new Headers(init?.headers).has('if-none-match'),
      ),
  ).toBe(true)
})

test.each([
  ['missing repository', firstPath, () => new Response(null, { status: 404 })],
  [
    'private repository',
    firstPath,
    () => json({ ...repository(), private: true }),
  ],
  ['identity mismatch', firstPath, () => json(repository(repositoryNames[1]))],
  [
    'redirect',
    firstPath,
    () =>
      new Response(null, {
        status: 301,
        headers: { location: 'https://github.com/' },
      }),
  ],
  [
    'hostile fields',
    releasePath,
    () => json({ ...release, tag_name: '<script>' }),
  ],
  [
    'malformed JSON',
    firstPath,
    () =>
      new Response('{', { headers: { 'content-type': 'application/json' } }),
  ],
  [
    'wrong release URL',
    releasePath,
    () =>
      json({ ...release, html_url: 'https://github.com.evil.example/release' }),
  ],
  [
    'disappearing release',
    releasePath,
    () => new Response(null, { status: 404 }),
  ],
  [
    'rate deadline',
    firstPath,
    () =>
      new Response(null, { status: 429, headers: { 'retry-after': '99999' } }),
  ],
  [
    'unresolved rate limit',
    firstPath,
    () => new Response(null, { status: 403, headers: { 'retry-after': '1' } }),
  ],
  [
    'server failure',
    '/repos/alvarorg14/reviewforge',
    () => new Response(null, { status: 503 }),
  ],
] as const)(
  'rejects %s without replacing the accepted snapshot',
  async (_label, target, failure) => {
    const options = await fixture()
    await syncGithub(options)
    const filename = join(options.directory, snapshotPath)
    const bytes = await readFile(filename, 'utf8')
    const cache = await readFile(join(options.directory, cachePath), 'utf8')
    await expect(
      syncGithub({
        ...options,
        fetch: mock((url) =>
          new URL(url).pathname === target ? failure() : response(url),
        ),
      }),
    ).rejects.toThrow('GitHub')
    expect(await readFile(filename, 'utf8')).toBe(bytes)
    await expect(
      readFile(join(options.directory, cachePath), 'utf8'),
    ).resolves.toBe(cache)
  },
)

test('honors retries after a timeout and a transient 5xx', async () => {
  const fetch = mock()
  vi.mocked(fetch).mockRejectedValueOnce(
    new DOMException('timeout', 'TimeoutError'),
  )
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 502 }))
  const wait = vi.fn(async () => {})
  const client = githubClient({ fetch, wait })
  expect(await client.get(firstPath, () => 'ok')).toBe('ok')
  expect(wait.mock.calls).toEqual([[250], [500]])
})

test('writes only a validated candidate, and dry run writes nothing', async () => {
  const options = await fixture()
  const output = '.artifacts/github.snapshot.json'
  await syncGithub({ ...options, output, dryRun: true })
  await expect(readFile(join(options.directory, output))).rejects.toThrow(
    'ENOENT',
  )
  expect((await syncGithub({ ...options, output })).changed).toBe(true)
  expect(
    parseSnapshot(
      await readFile(join(options.directory, output), 'utf8'),
      portfolio,
    ).schemaVersion,
  ).toBe(2)
  await expect(readFile(join(options.directory, snapshotPath))).rejects.toThrow(
    'ENOENT',
  )
  await expect(
    syncGithub({ ...options, output: 'public/data.json' }),
  ).rejects.toThrow('outside served')
  await mkdir(join(options.directory, 'data'))
  await writeFile(join(options.directory, snapshotPath), '{}')
  await expect(syncGithub(options)).rejects.toThrow()
  expect(await readFile(join(options.directory, snapshotPath), 'utf8')).toBe(
    '{}',
  )
})

test('rejects retired, unapproved and noncanonical endpoints before fetching', async () => {
  const fetch = mock()
  const client = githubClient({ fetch })
  for (const path of [
    retiredPath,
    firstPath + '/pulls/1',
    '/repos/unir-tfm-devops/infra-github',
    firstPath + '?per_page=1',
    firstPath + '/',
  ]) {
    await expect(client.get(path, () => null)).rejects.toThrow(
      'Unapproved GitHub endpoint',
    )
  }
  expect(fetch).not.toHaveBeenCalled()
})

test('ignores a v1 cache digest and discards unapproved validators even with the accepted digest', async () => {
  const options = await fixture()
  await syncGithub(options)
  const bytes = await readFile(join(options.directory, snapshotPath), 'utf8')
  const { contributions: _removed, ...parsed } = parseSnapshot(bytes, portfolio)
  const oldBytes = JSON.stringify({
    ...parsed,
    schemaVersion: 1,
    contribution: {},
  })
  const digest = (value: string) =>
    createHash('sha256').update(value).digest('hex')
  const cache = join(options.directory, cachePath)
  const endpoints = {
    [firstPath]: { etag: '"stale"' },
    [retiredPath]: { etag: '"retired"' },
    [`/repos/${repositoryNames[1]}/releases/latest`]: {
      etag: '"missing-release"',
    },
  }
  await writeFile(
    cache,
    JSON.stringify({ digest: digest(oldBytes), endpoints }),
  )
  const fetch = mock()
  await syncGithub({ ...options, fetch, dryRun: true })
  expect(vi.mocked(fetch).mock.calls).toHaveLength(10)
  expect(
    vi
      .mocked(fetch)
      .mock.calls.every(
        ([, init]) => !new Headers(init?.headers).has('if-none-match'),
      ),
  ).toBe(true)
  expect(await readFile(cache, 'utf8')).toBe(
    JSON.stringify({ digest: digest(oldBytes), endpoints }),
  )
  expect(await readFile(join(options.directory, snapshotPath), 'utf8')).toBe(
    bytes,
  )

  await writeFile(cache, JSON.stringify({ digest: digest(bytes), endpoints }))
  vi.mocked(fetch).mockClear()
  await syncGithub({ ...options, fetch })
  const validators = vi.mocked(fetch).mock.calls.flatMap(([url, init]) => {
    const etag = new Headers(init?.headers).get('if-none-match')
    return etag ? [[new URL(String(url)).pathname, etag]] : []
  })
  expect(validators).toEqual([[firstPath, '"stale"']])
  expect(await readFile(cache, 'utf8')).not.toContain(retiredPath)
})

const githubPR = (number: number) => ({
  fullName: 'example/fixture',
  number,
  url: `https://github.com/example/fixture/pull/${number}`,
  mergedAt: date,
  mergeCommitSha: 'a'.repeat(40),
})
const editorialPR = (number: number) => ({
  id: `example-${number}`,
  title: 'Synthetic contribution',
  summary: 'Synthetic change for contribution validation.',
  attribution: 'co-author',
  pullRequestUrl: githubPR(number).url,
  mergeCommitUrl: `https://github.com/example/fixture/commit/${githubPR(number).mergeCommitSha}`,
})

test('requires a strict v2 snapshot and rejects unapproved editorial or snapshot records', () => {
  const { contributions: _removed, ...snapshot } = acceptedSnapshot
  const read = (input: unknown) =>
    parseSnapshot(JSON.stringify(input), portfolio)
  expect(() =>
    read({ ...snapshot, schemaVersion: 1, contribution: githubPR(1) }),
  ).toThrow(/version 2.*regenerate/i)
  expect(() => read(snapshot)).toThrow()
  expect(() => read({ ...snapshot, contributions: null })).toThrow()
  expect(() =>
    read({ ...acceptedSnapshot, contribution: githubPR(1) }),
  ).toThrow()
  expect(() => read({ ...snapshot, contributions: [githubPR(1)] })).toThrow(
    'approved',
  )
  expect(() =>
    read({
      ...acceptedSnapshot,
      repositories: acceptedSnapshot.repositories.toReversed(),
    }),
  ).toThrow('canonical order')
  const unapproved = portfolioSchema.parse({
    ...portfolio,
    contributions: [editorialPR(1)],
  })
  expect(() =>
    parseSnapshot(JSON.stringify(acceptedSnapshot), unapproved),
  ).toThrow('editorial merge record')
})

test('matches synthetic approved contributions in canonical order with unique URLs and merge evidence', () => {
  const entries = [githubPR(1), githubPR(2)]
  const schema = githubSnapshotSchema(
    entries.map(({ fullName, number }) => ({ fullName, number })),
  )
  const candidate = schema.parse({
    ...acceptedSnapshot,
    contributions: entries,
  })
  const input = portfolioSchema.parse({
    ...portfolio,
    contributions: [editorialPR(1), editorialPR(2)],
  })
  expect(validateEditorialSnapshot(candidate, input).contributions).toEqual(
    entries,
  )
  for (const contributions of [
    entries.toReversed(),
    [entries[0], entries[0]],
    [entries[0]],
    [entries[0], githubPR(3)],
    [
      { ...entries[0], url: 'https://github.com/example/other/pull/1' },
      entries[1],
    ],
    [{ ...entries[0], mergedAt: null }, entries[1]],
  ]) {
    expect(
      schema.safeParse({ ...acceptedSnapshot, contributions }).success,
    ).toBe(false)
  }
  for (const contributions of [
    [editorialPR(1)],
    [editorialPR(1), { ...editorialPR(1), id: 'other' }],
    [editorialPR(1), { ...editorialPR(2), mergeCommitUrl: undefined }],
    [
      editorialPR(1),
      {
        ...editorialPR(2),
        mergeCommitUrl: `https://github.com/example/fixture/commit/${'b'.repeat(40)}`,
      },
    ],
  ]) {
    expect(() =>
      validateEditorialSnapshot(
        candidate,
        portfolioSchema.parse({ ...input, contributions }),
      ),
    ).toThrow('editorial merge record')
  }
})
