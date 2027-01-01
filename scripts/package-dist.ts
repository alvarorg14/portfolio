import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { create } from 'tar'
import { verifyArchive } from './archive.ts'
import {
  artifactDirectory,
  distributionFiles,
  fileManifest,
  manifestPath,
  sha256,
} from './distribution.ts'
import { output, serveOutput } from './static-server.ts'

const require = createRequire(import.meta.url)
const destination = join(artifactDirectory, 'release')
await mkdir(destination, { recursive: true })
const manifest = await readFile(manifestPath, 'utf8')
const paths = await distributionFiles(output)
assert.equal(await fileManifest(output, paths), manifest)
const archive = join(destination, 'portfolio.tar.gz')
await create(
  { cwd: output, file: archive, gzip: true, portable: true, noMtime: true },
  paths,
)
const digest = sha256(await readFile(archive))
await verifyArchive(archive, digest, manifest, async (directory) => {
  const server = await serveOutput({ directory })
  try {
    for (const [path, status, pattern] of [
      ['/', 200, /Platform Engineer/],
      ['/projects/local-pvc-exporter/', 200, /Local PVC Exporter/],
      ['/resume.pdf', 200, /^%PDF-/],
      ['/robots.txt', 200, /Sitemap:/],
      ['/missing/archive-smoke/', 404, /Page not found/],
    ] as const) {
      const response = await fetch(server.origin + path)
      assert.equal(response.status, status)
      assert.match(await response.text(), pattern)
      assert(response.headers.has('content-security-policy'))
    }
  } finally {
    await server.close()
  }
})
const actualCommit = execFileSync('git', ['rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim()
if (process.env.GITHUB_ACTIONS === 'true')
  assert.equal(actualCommit, process.env.GITHUB_SHA)
const gitClean =
  execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], {
    encoding: 'utf8',
  }) === ''
const trusted =
  process.env.GITHUB_ACTIONS === 'true' &&
  process.env.GITHUB_EVENT_NAME === 'push' &&
  process.env.GITHUB_REPOSITORY === 'alvarorg14/portfolio' &&
  process.env.GITHUB_REF === 'refs/heads/main'
if (trusted)
  assert(
    gitClean,
    'Trusted main packaging requires a clean tracked working tree.',
  )
const provenance = {
  repository: process.env.GITHUB_REPOSITORY ?? 'alvarorg14/portfolio',
  commit: actualCommit,
  cleanTrackedTree: gitClean,
  event: process.env.GITHUB_EVENT_NAME ?? 'local',
  ref: process.env.GITHUB_REF ?? null,
  run: process.env.GITHUB_RUN_ID ?? null,
  attempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
  eligibleForReleaseReview: trusted,
  tools: {
    node: process.version,
    pnpm: execFileSync('pnpm', ['--version'], { encoding: 'utf8' }).trim(),
    nuxt: require('nuxt/package.json').version,
    playwright: require('@playwright/test/package.json').version,
    lighthouse: require('lighthouse/package.json').version,
  },
  manifestSha256: sha256(manifest),
  archiveSha256: digest,
}
await writeFile(join(destination, 'files.sha256'), manifest)
await writeFile(
  join(destination, 'archive.sha256'),
  `${digest}  portfolio.tar.gz\n`,
)
await writeFile(
  join(destination, 'provenance.json'),
  JSON.stringify(provenance, null, 2) + '\n',
)
console.log(
  `Verified ${paths.length} extracted files. Manifest SHA-256 ${provenance.manifestSha256}.`,
)
if (process.env.GITHUB_STEP_SUMMARY) {
  await writeFile(
    process.env.GITHUB_STEP_SUMMARY,
    `\nStatic manifest SHA-256: \`${provenance.manifestSha256}\`\n`,
    { flag: 'a' },
  )
}
