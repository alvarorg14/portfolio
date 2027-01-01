# Development

Start with the exact Node.js and pnpm versions in the [README](../README.md). Run commands from the repository root. The dependency registry and Playwright's browser distribution are required during setup.

## Layout

| Path                                        | Responsibility                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| `app/app.vue`, `app/layouts/`, `app/pages/` | Nuxt application, layout, and prerendered portfolio homepage                     |
| `app/assets/css/`                           | Theme tokens, font definitions, reusable design styles, and Tailwind CSS imports |
| `shared/content/`                           | Runtime schemas and inferred TypeScript types                                    |
| `public/`                                   | Versioned assets copied into the static output                                   |
| `tests/unit/`, `tests/e2e/`                 | Schema, browser behavior, and screenshot checks                                  |
| `.github/workflows/ci.yml`                  | Read-only checks on pull requests and pushes to main                             |
| `docs/design/reference/`                    | Supplied, unmodified design exports                                              |

## Workflow

1. Run `pnpm dev` for live editing and `pnpm format` before linting.
2. Run `pnpm generate` to prerender the homepage. Configure new static routes in `nuxt.config.ts` as those routes are implemented.
3. Run `pnpm preview:static` to inspect `.output/public/`. Unrecognized paths return HTTP 404 in the preview.
4. Stop the preview and run `pnpm test:e2e`. Playwright starts and stops its own static server and covers desktop and mobile Chromium. Run a specific profile with `pnpm test:e2e --project=mobile-chromium`.
5. Run `pnpm check` after browser setup to reproduce the CI checks locally.

If ESLint cannot find `.nuxt/eslint.config.mjs`, run `pnpm exec nuxt prepare`. If Playwright cannot find its browser executable, rerun `pnpm exec playwright install chromium` after installing the locked packages. If port 4173 is occupied, stop the conflicting local server before running the browser suite. The Playwright HTML report is available through `pnpm exec playwright show-report`.

## CI

GitHub Actions uses the same Node and pnpm pins as local development. It installs from the frozen lockfile, runs ESLint and Prettier, type-checks application and test code, runs Vitest, generates the site once, and runs Playwright against that output. Browser reports are retained for seven days on failed runs when available.

## Homepage review images

After installing Chromium and running `pnpm generate`, run `pnpm test:e2e --project=chromium homepage-visual.spec.ts`. Find the images in `test-results/homepage-visual-*`. The test captures full-page dark and light images at 1348 × 925 and 390 × 844 plus the desktop dark first viewport, using DPR 1 and disabled animations. Successful pull-request CI runs retain these files in the `homepage-review` artifact for seven days.
