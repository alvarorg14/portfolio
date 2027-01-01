import { defineConfig, devices } from '@playwright/test'

const suite = process.env.PORTFOLIO_BROWSER_SUITE ?? 'e2e'
const port = Number(
  process.env.PORTFOLIO_BROWSER_PORT ??
    (process.env.PORTFOLIO_CSP_REPORT_ONLY === '1' ? 4174 : 4173),
)
const baseURL = `http://127.0.0.1:${port}`
const report = suite + (process.env.PORTFOLIO_REPORT_SUFFIX ?? '')
const outputDir =
  suite === 'e2e' ? 'test-results' : `.artifacts/${report}/results`
const chromiumProfiles = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
]

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  outputDir,
  workers: 2,
  reporter: [
    ['list'],
    [
      'html',
      {
        open: 'never',
        outputFolder:
          suite === 'e2e' ? 'playwright-report' : `.artifacts/${report}/html`,
      },
    ],
  ],
  snapshotPathTemplate: '{testDir}/baselines/{arg}{ext}',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects:
    suite === 'e2e'
      ? [
          ...chromiumProfiles.map((project) => ({
            ...project,
            testIgnore: /(?:a11y|baseline|csp)\.spec\.ts$/,
          })),
          {
            name: 'firefox',
            testMatch: '**/cross-browser.spec.ts',
            use: { ...devices['Desktop Firefox'] },
          },
          {
            name: 'webkit',
            testMatch: '**/cross-browser.spec.ts',
            use: { ...devices['iPhone 13'] },
          },
        ]
      : suite === 'visual'
        ? [
            {
              name: 'visual',
              testMatch: '**/baseline.spec.ts',
              use: { browserName: 'chromium', deviceScaleFactor: 1 },
            },
          ]
        : chromiumProfiles.map((project) => ({
            ...project,
            testMatch: suite === 'a11y' ? '**/*a11y.spec.ts' : '**/csp.spec.ts',
          })),
  webServer: {
    command: 'node scripts/preview-static.ts',
    env: { PORT: String(port) },
    url: baseURL,
    reuseExistingServer: false,
  },
})
