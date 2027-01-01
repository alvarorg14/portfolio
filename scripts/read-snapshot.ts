import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  githubSnapshot,
  validateEditorialSnapshot,
} from '../shared/content/github.ts'
import type { Portfolio } from '../shared/content/schema.ts'

export const snapshotPath = 'data/github.snapshot.json'

export function parseSnapshot(bytes: string, portfolio: Portfolio) {
  return validateEditorialSnapshot(
    githubSnapshot.parse(JSON.parse(bytes)),
    portfolio,
  )
}

export function readSnapshot(directory: string, portfolio: Portfolio) {
  const filename = join(directory, snapshotPath)
  try {
    return parseSnapshot(readFileSync(filename, 'utf8'), portfolio)
  } catch (error) {
    throw new Error(
      `Invalid or missing ${snapshotPath}. Restore a verified snapshot or run pnpm github:sync.`,
      { cause: error },
    )
  }
}
