import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { portfolioSchema } from '../shared/content/schema.ts'
import { root } from './content.ts'
import { sha256 } from './distribution.ts'
import { parseSnapshot, snapshotPath } from './read-snapshot.ts'

const [command, folder, base] = process.argv.slice(2)
assert(command === 'record' || command === 'verify', 'Use record or verify.')
assert(
  folder && base && /^[a-f0-9]{40}$/.test(base),
  'Expected a candidate directory and full base SHA.',
)
const portfolio = portfolioSchema.parse(
  JSON.parse(await readFile(join(root, 'content/en/portfolio.json'), 'utf8')),
)
const snapshot = await readFile(join(folder, 'github.snapshot.json'), 'utf8')
const prior = await readFile(join(root, snapshotPath), 'utf8')
const candidate = parseSnapshot(snapshot, portfolio)
const previous = parseSnapshot(prior, portfolio)
assert.notEqual(snapshot, prior, 'Candidate is unchanged.')
const changed = candidate.repositories.filter(
  (entry, index) =>
    JSON.stringify(entry) !== JSON.stringify(previous.repositories[index]),
)
const contributionsChanged =
  JSON.stringify(candidate.contributions) !==
  JSON.stringify(previous.contributions)
assert(
  changed.length || contributionsChanged,
  'Candidate changed only the snapshot timestamp.',
)
assert(
  new Date(candidate.snapshotAt) >= new Date(previous.snapshotAt),
  'Candidate predates the accepted snapshot.',
)
const checksum = sha256(snapshot)
const comparison = [
  'Base commit ' + base,
  'Accepted snapshot ' + previous.snapshotAt,
  'Candidate snapshot ' + candidate.snapshotAt,
  'Changed repository facts ' +
    (changed.map(({ fullName }) => fullName).join(', ') || 'none'),
  ...(candidate.contributions.length
    ? [
        'Contribution verification ' +
          (contributionsChanged ? 'updated' : 'unchanged'),
      ]
    : []),
  '',
].join('\n')

if (command === 'record') {
  await writeFile(join(folder, 'base.txt'), base + '\n')
  await writeFile(
    join(folder, 'github.snapshot.sha256'),
    checksum + '  github.snapshot.json\n',
  )
  await writeFile(join(folder, 'comparison.txt'), comparison)
} else {
  assert.equal(await readFile(join(folder, 'base.txt'), 'utf8'), base + '\n')
  assert.equal(
    await readFile(join(folder, 'github.snapshot.sha256'), 'utf8'),
    checksum + '  github.snapshot.json\n',
  )
  assert.equal(
    await readFile(join(folder, 'comparison.txt'), 'utf8'),
    comparison,
  )
}
console.log(comparison)
