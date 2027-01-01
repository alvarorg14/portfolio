import { execFileSync } from 'node:child_process'
import { loadContent } from './content.ts'
import { clearDistribution } from './distribution.ts'
import { withChromium } from './cloudflare-chromium.ts'
import { output } from './static-server.ts'
import { verifyStaticOutput } from './verify-static-output.ts'

export function cloudflareTarget(branch: string | undefined) {
  if (!branch || /[\s\p{Cc}]/u.test(branch) || branch.startsWith('refs/'))
    throw new Error('WORKERS_CI_BRANCH must be an unqualified Git branch name.')
  return branch === 'main' ? 'production' : 'preview'
}

if (import.meta.main) {
  try {
    const branch = process.env.WORKERS_CI_BRANCH
    const target = cloudflareTarget(branch)
    const preview = target === 'preview'
    console.log(
      JSON.stringify({
        branch,
        commit: process.env.WORKERS_CI_COMMIT_SHA ?? 'local',
        target,
      }),
    )
    execFileSync('pnpm', ['content:check'], { stdio: 'inherit' })
    await withChromium((env) =>
      execFileSync('pnpm', preview ? ['generate', '--preview'] : ['generate'], {
        stdio: 'inherit',
        env,
      }),
    )
    const paths = await verifyStaticOutput(output, loadContent(), preview)
    console.log(`Verified ${paths.length} static files for ${target}.`)
  } catch (error) {
    await clearDistribution(output)
    throw error
  }
}
