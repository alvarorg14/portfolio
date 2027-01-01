import { spawnSync } from 'node:child_process'

const suite = process.argv[2]
if (!['a11y', 'visual', 'csp'].includes(suite ?? ''))
  throw new Error('Choose a11y, visual or csp.')
const phases = suite === 'csp' ? ['report-only', 'enforced'] : ['ordinary']
for (const phase of phases) {
  const run = spawnSync('playwright', ['test', ...process.argv.slice(3)], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PORTFOLIO_BROWSER_SUITE: suite,
      PORTFOLIO_CSP_REPORT_ONLY: phase === 'report-only' ? '1' : '0',
      PORTFOLIO_REPORT_SUFFIX: suite === 'csp' ? '-' + phase : '',
    },
  })
  if (run.error) throw run.error
  if (run.status !== 0) process.exit(run.status ?? 1)
}
