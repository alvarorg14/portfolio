import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { expect, test } from 'vitest'
import { root } from '../../scripts/content.ts'

test('publication proposes a single-file PR, reuses it and retains a candidate if PR access fails', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-publish-'))
  try {
    const remote = join(directory, 'remote.git')
    const working = join(directory, 'workspace')
    const bin = join(directory, 'bin')
    const summary = join(directory, 'summary')
    const fakePulls = join(directory, 'pulls.json')
    const candidate = join(working, '.artifacts/snapshot-candidate')
    await mkdir(bin)
    await mkdir(join(working, 'data'), { recursive: true })
    await mkdir(candidate, { recursive: true })
    await writeFile(join(bin, 'node'), '#!/bin/sh\nexit 0\n', { mode: 0o755 })
    await writeFile(
      join(bin, 'gh'),
      `#!/bin/sh
if [ "$1" = api ]; then
  test "${'$'}{PORTFOLIO_FIXTURE_NO_ACCESS:-0}" = 0 || exit 1
  cat "$PORTFOLIO_FIXTURE_PULLS"
elif [ "$1" = pr ]; then
  printf '%s\\n' 'https://github.com/alvarorg14/portfolio/pull/42'
else
  exit 1
fi
`,
      { mode: 0o755 },
    )
    await writeFile(fakePulls, '[]')
    const git = (...args: string[]) =>
      execFileSync('git', args, {
        cwd: working,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim()
    git('init', '--bare', '--initial-branch=main', remote)
    git('init', '--initial-branch=main')
    git('config', 'user.name', 'Fixture')
    git('config', 'user.email', 'fixture@example.com')
    await writeFile(join(working, 'data/github.snapshot.json'), '{}\n')
    await writeFile(join(working, 'README.md'), 'fixture')
    git('add', '--', 'README.md', 'data/github.snapshot.json')
    git('commit', '-m', 'Base')
    git('remote', 'add', 'origin', remote)
    git('push', 'origin', 'main')
    const base = git('rev-parse', 'HEAD')
    await writeFile(
      join(candidate, 'github.snapshot.json'),
      '{"fixture":true}\n',
    )
    const publish = (access: boolean) =>
      spawnSync('bash', [join(root, 'scripts/publish-snapshot.sh')], {
        cwd: working,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: bin + delimiter + process.env.PATH,
          GITHUB_REPOSITORY: 'alvarorg14/portfolio',
          GITHUB_REF: 'refs/heads/main',
          GITHUB_EVENT_NAME: 'schedule',
          GITHUB_SHA: base,
          GITHUB_STEP_SUMMARY: summary,
          PORTFOLIO_FIXTURE_PULLS: fakePulls,
          PORTFOLIO_FIXTURE_NO_ACCESS: access ? '0' : '1',
        },
      })
    let run = publish(false)
    expect(run.status, run.stderr).toBe(0)
    expect(await readFile(summary, 'utf8')).toContain('Manual PR required')
    expect(
      git('ls-remote', '--heads', 'origin', 'automation/github-snapshot'),
    ).toBe('')
    run = publish(true)
    expect(run.status, run.stderr).toBe(0)
    const branch = git('rev-parse', 'HEAD')
    expect(git('diff', '--name-only', base, branch)).toBe(
      'data/github.snapshot.json',
    )
    git('checkout', '--detach', base)
    await writeFile(
      fakePulls,
      JSON.stringify([
        {
          base: { ref: 'main' },
          head: {
            ref: 'automation/github-snapshot',
            sha: branch,
            repo: { full_name: 'alvarorg14/portfolio' },
          },
          user: { login: 'github-actions[bot]' },
          html_url: 'https://github.com/alvarorg14/portfolio/pull/42',
        },
      ]),
    )
    run = publish(true)
    expect(run.status, run.stderr).toBe(0)
    expect(await readFile(summary, 'utf8')).toContain(
      'Candidate already proposed',
    )
    expect(git('rev-parse', 'HEAD')).toBe(base)
    git('commit', '--allow-empty', '-m', 'Advanced main')
    git('push', 'origin', 'HEAD:main')
    git('checkout', '--detach', base)
    run = publish(true)
    expect(run.status).toBe(1)
    expect(run.stdout).toContain('Main advanced')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
