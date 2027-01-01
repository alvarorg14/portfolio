import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { extract, list } from 'tar'
import { fileManifest, sha256, validFilePath } from './distribution.ts'

export async function verifyArchive(
  archive: string,
  expectedDigest: string,
  manifest: string,
  smoke: (directory: string) => Promise<void>,
) {
  assert.equal(
    sha256(await readFile(archive)),
    expectedDigest,
    'Archive digest mismatch.',
  )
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
  await list({
    file: archive,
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
  assert.deepEqual(
    invalid,
    [],
    'Archive contains an unexpected path, duplicate or link.',
  )
  assert.deepEqual(seen, paths, 'Archive inventory mismatch.')
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-release-'))
  try {
    await extract({ file: archive, cwd: directory, strict: true })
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
