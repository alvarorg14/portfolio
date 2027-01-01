import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { chromium } from '@playwright/test'

// Playwright's Ubuntu 24.04 Chromium libraries, plus its font runtime.
const chromiumLibraries = [
  'libasound2t64',
  'libatk-bridge2.0-0t64',
  'libatk1.0-0t64',
  'libatspi2.0-0t64',
  'libcairo2',
  'libcups2t64',
  'libdbus-1-3',
  'libdrm2',
  'libfontconfig1',
  'libfreetype6',
  'libgbm1',
  'libglib2.0-0t64',
  'libnspr4',
  'libnss3',
  'libpango-1.0-0',
  'libx11-6',
  'libxcb1',
  'libxcomposite1',
  'libxdamage1',
  'libxext6',
  'libxfixes3',
  'libxkbcommon0',
  'libxrandr2',
]

async function assertChromiumLaunches(env: NodeJS.ProcessEnv) {
  const browser = await chromium.launch({ env, timeout: 15_000 })
  await browser.close()
}

export async function withChromium(generate: (env: NodeJS.ProcessEnv) => void) {
  execFileSync('pnpm', ['exec', 'playwright', 'install', 'chromium'], {
    stdio: 'inherit',
  })
  try {
    await assertChromiumLaunches(process.env)
  } catch (error) {
    if (
      !(error instanceof Error) ||
      !/missing dependencies to run browsers|error while loading shared libraries/i.test(
        error.message,
      ) ||
      process.platform !== 'linux' ||
      process.arch !== 'x64'
    )
      throw error

    const release = await readFile('/etc/os-release', 'utf8')
    if (
      !/^VERSION_ID="24\.04"$/m.test(release) ||
      !/^ID=ubuntu$/m.test(release)
    )
      throw error
    const missing = error.message.match(
      /error while loading shared libraries: ([\w.+-]+)/,
    )?.[1]
    console.log(
      `Preparing missing Ubuntu Chromium libraries without sudo${missing ? ` (${missing})` : ''}.`,
    )
    const directory = await mkdtemp(join(tmpdir(), 'portfolio-chromium-'))
    try {
      const archives = join(directory, 'archives')
      await mkdir(join(archives, 'partial'), { recursive: true })
      const download = [
        '-o',
        'Debug::NoLocking=1',
        '-o',
        `Dir::Cache::archives=${archives}`,
        'install',
        '--download-only',
        '--no-install-recommends',
        '--yes',
        ...chromiumLibraries,
      ]
      const apt = (args: string[]) =>
        execFileSync('apt-get', args, { stdio: 'inherit' })
      try {
        apt(download)
      } catch {
        // The build image may have cleaned the system package lists.
        const lists = join(directory, 'lists')
        await mkdir(join(lists, 'partial'), { recursive: true })
        const options = ['-o', `Dir::State::lists=${lists}`]
        apt([
          ...options,
          '-o',
          'Acquire::Languages=none',
          'update',
          '--error-on=any',
        ])
        apt([...options, ...download])
      }
      const packages = (await readdir(archives)).filter((name) =>
        name.endsWith('.deb'),
      )
      if (!packages.length) throw error
      for (const name of packages)
        execFileSync('dpkg-deb', ['-x', join(archives, name), directory], {
          stdio: 'inherit',
        })
      const env = {
        ...process.env,
        LD_LIBRARY_PATH: [
          join(directory, 'usr/lib/x86_64-linux-gnu'),
          join(directory, 'lib/x86_64-linux-gnu'),
          process.env.LD_LIBRARY_PATH,
        ]
          .filter(Boolean)
          .join(delimiter),
      }
      await assertChromiumLaunches(env)
      generate(env)
      return
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  }
  generate(process.env)
}
