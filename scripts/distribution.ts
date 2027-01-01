import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { root } from './content.ts'

export const artifactDirectory = join(root, '.artifacts')
export const manifestPath = join(artifactDirectory, 'files.sha256')
export const sha256 = (bytes: Uint8Array | string) =>
  createHash('sha256').update(bytes).digest('hex')

export function validFilePath(path: string) {
  return (
    path.length <= 240 &&
    path
      .split('/')
      .every(
        (part) =>
          /^[\w.-]+$/.test(part) &&
          part !== '.' &&
          part !== '..' &&
          !part.endsWith('.'),
      )
  )
}

export async function distributionFiles(root: string) {
  const paths: string[] = []
  async function walk(directory: string) {
    for (const entry of await readdir(join(root, directory), {
      withFileTypes: true,
    })) {
      const path = directory + entry.name
      assert(validFilePath(path), `Invalid distribution path: ${path}`)
      if (entry.isDirectory()) await walk(path + '/')
      else {
        assert(
          entry.isFile(),
          `Distribution entry is not a regular file: ${path}`,
        )
        paths.push(path)
      }
    }
  }
  await walk('')
  return paths.sort()
}

export async function fileManifest(root: string, paths?: string[]) {
  paths ??= await distributionFiles(root)
  return (
    await Promise.all(
      paths.map(
        async (path) =>
          `${sha256(await readFile(join(root, path)))}  ${path}\n`,
      ),
    )
  ).join('')
}

export async function writeManifest(directory: string, paths: string[]) {
  await mkdir(artifactDirectory, { recursive: true })
  await writeFile(manifestPath, await fileManifest(directory, paths))
}
