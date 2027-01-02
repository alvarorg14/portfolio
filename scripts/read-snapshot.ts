import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  githubSnapshot,
  validateEditorialSnapshot,
} from '../shared/content/github.ts'
import type { Portfolio } from '../shared/content/schema.ts'

export const snapshotPath = 'data/github.snapshot.json'

export function parseSnapshot(bytes: string, portfolio: Portfolio) {
  const data = JSON.parse(bytes)
  if (data?.schemaVersion !== 2)
    throw new Error(
      'Expected GitHub snapshot schema version 2. Restore the verified v2 snapshot from the current base and regenerate any older candidate.',
    )
  return validateEditorialSnapshot(githubSnapshot.parse(data), portfolio)
}

export function readSnapshot(directory: string, portfolio: Portfolio) {
  const filename = join(directory, snapshotPath)
  try {
    return parseSnapshot(readFileSync(filename, 'utf8'), portfolio)
  } catch (error) {
    throw new Error(
      `Invalid or missing ${snapshotPath}. Restore a verified v2 snapshot from the current base. ${error instanceof Error ? error.message : ''}`.trim(),
      { cause: error },
    )
  }
}
