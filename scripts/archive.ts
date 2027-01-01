import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { extract, list } from 'tar'
import { fileManifest, sha256, validFilePath } from './distribution.ts'

export async function verifyArchive(
  archive: string,
  expectedDigest: string,
  manifest: string,
  smoke: (directory: string) => Promise<void>,
) {
  const bytes = await readFile(archive)
  assert.equal(sha256(bytes), expectedDigest, 'Archive digest mismatch.')
  const paths = new Set<string>()
  for (const line of manifest.trimEnd().split('\n')) {
    const match = /^[a-f0-9]{64} {2}(.+)$/.exec(line)
    assert(
      match && validFilePath(match[1]!) && !paths.has(match[1]!),
      'Invalid file manifest path.',
    )
    paths.add(match[1]!)
  }
  const seen = new Set<string>()
  const invalid: string[] = []
  const listing = list({
    strict: true,
    onReadEntry(entry) {
      if (
        entry.type !== 'File' ||
        !paths.has(entry.path) ||
        seen.has(entry.path) ||
        !validFilePath(entry.path)
      ) {
        invalid.push(entry.path)
      }
      seen.add(entry.path)
    },
  })
  await pipeline(Readable.from([bytes]), listing)
  assert.deepEqual(
    invalid,
    [],
    'Archive contains an unexpected path, duplicate or link.',
  )
  assert.deepEqual(seen, paths, 'Archive inventory mismatch.')
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-release-'))
  try {
    await pipeline(
      Readable.from([bytes]),
      extract({ cwd: directory, strict: true }),
    )
    assert.equal(
      await fileManifest(directory),
      manifest,
      'Extracted file manifest mismatch.',
    )
    await smoke(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
