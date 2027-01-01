# Development

Start with the exact Node.js and pnpm versions in the [README](../README.md). Run commands from the repository root. The dependency registry and Playwright's browser distribution are required during setup.

## Layout

| Path                                        | Responsibility                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| `app/app.vue`, `app/layouts/`, `app/pages/` | Nuxt application, layout, and prerendered design-system sample                   |
| `app/assets/css/`                           | Theme tokens, font definitions, reusable design styles, and Tailwind CSS imports |
| `shared/content/`                           | Runtime schemas and inferred TypeScript types                                    |
| `public/`                                   | Versioned assets copied into the static output                                   |
| `tests/unit/`, `tests/e2e/`                 | Schema tests and browser smoke tests                                             |
| `.github/workflows/ci.yml`                  | Read-only checks on pull requests and pushes to main                             |
| `docs/design/reference/`                    | Supplied, unmodified design exports                                              |

## Workflow

1. Run `pnpm dev` for live editing and `pnpm format` before linting.
2. Run `pnpm generate` to prerender the foundation page. Configure new static routes in `nuxt.config.ts` as those routes are implemented.
3. Run `pnpm preview:static` to inspect `.output/public/`. Unrecognized paths return HTTP 404 in the preview.
4. Stop the preview and run `pnpm test:e2e`. Playwright starts and stops its own static server and covers desktop and mobile Chromium. Run a specific profile with `pnpm test:e2e --project=mobile-chromium`.
5. Run `pnpm check` after browser setup to reproduce the CI checks locally.

If ESLint cannot find `.nuxt/eslint.config.mjs`, run `pnpm exec nuxt prepare`. If Playwright cannot find its browser executable, rerun `pnpm exec playwright install chromium` after installing the locked packages. If port 4173 is occupied, stop the conflicting local server before running the browser suite. The Playwright HTML report is available through `pnpm exec playwright show-report`.

## CI

GitHub Actions uses the same Node and pnpm pins as local development. It installs from the frozen lockfile, runs ESLint and Prettier, type-checks application and test code, runs Vitest, generates the site once, and runs Playwright against that output. Browser reports are retained for seven days on failed runs when available.
