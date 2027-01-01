import { parseArgs } from 'node:util'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { portfolioSchema } from '../shared/content/schema.ts'
import { root } from './content.ts'
import { syncGithub } from './github-snapshot.ts'

try {
  const { values } = parseArgs({
    options: { 'dry-run': { type: 'boolean' }, output: { type: 'string' } },
  })
  const portfolio = portfolioSchema.parse(
    JSON.parse(await readFile(join(root, 'content/en/portfolio.json'), 'utf8')),
  )
  const result = await syncGithub({
    directory: root,
    portfolio,
    dryRun: values['dry-run'],
    output: values.output,
    token: process.env.PORTFOLIO_GITHUB_TOKEN,
  })
  console.log(
    `GitHub checked ${result.checkedAt}. Snapshot ${result.changed ? 'changed' : 'unchanged'} (${result.snapshotAt}).`,
  )
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message.split('\n')[0]
      : 'GitHub refresh failed.',
  )
  process.exitCode = 1
}
