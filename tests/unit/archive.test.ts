import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { create } from 'tar'
import { expect, test, vi } from 'vitest'
import { verifyArchive } from '../../scripts/archive.ts'
import {
  distributionFiles,
  fileManifest,
  sha256,
  validFilePath,
} from '../../scripts/distribution.ts'

test('round-trips an archive and rejects altered, missing, additional, duplicate and linked entries', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'portfolio-archive-test-'))
  const directory = join(temp, 'files')
  const archive = join(temp, 'assets.tar.gz')
  const smoke = vi.fn(async () => {})
  try {
    await mkdir(directory)
    await writeFile(join(directory, 'index.html'), 'home')
    await writeFile(join(directory, '_headers'), 'headers')
    await writeFile(join(directory, '.well-known'), 'hidden file')
    const manifest = await fileManifest(directory)
    const paths = await distributionFiles(directory)
    const pack = async (paths: string[]) => {
      await create({ cwd: directory, file: archive, gzip: true }, paths)
      return sha256(await readFile(archive))
    }
    await verifyArchive(archive, await pack(paths), manifest, smoke)
    expect(smoke).toHaveBeenCalledOnce()
    await expect(
      verifyArchive(archive, '0'.repeat(64), manifest, smoke),
    ).rejects.toThrow('Archive digest mismatch')
    await expect(
      verifyArchive(archive, await pack(['index.html']), manifest, smoke),
    ).rejects.toThrow('inventory mismatch')
    await expect(
      verifyArchive(
        archive,
        await pack([...paths, '_headers']),
        manifest,
        smoke,
      ),
    ).rejects.toThrow('duplicate')
    await writeFile(join(directory, 'extra.txt'), 'extra')
    await expect(
      verifyArchive(
        archive,
        await pack([...paths, 'extra.txt']),
        manifest,
        smoke,
      ),
    ).rejects.toThrow('unexpected path')
    await writeFile(join(directory, 'index.html'), 'changed')
    await expect(
      verifyArchive(archive, await pack(paths), manifest, smoke),
    ).rejects.toThrow('file manifest mismatch')
    await rm(join(directory, 'index.html'))
    await symlink('_headers', join(directory, 'index.html'))
    await expect(
      verifyArchive(archive, await pack(paths), manifest, smoke),
    ).rejects.toThrow('link')
    await expect(distributionFiles(directory)).rejects.toThrow(
      'not a regular file',
    )
    expect(
      ['../index.html', '/index.html', 'foo//bar', 'foo\\bar'].map(
        validFilePath,
      ),
    ).toEqual([false, false, false, false])
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
