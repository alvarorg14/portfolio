# Development

Start with the exact Node.js and pnpm versions in the [README](../README.md). Run commands from the repository root. Setup uses the dependency registry and Playwright's browser distribution.

## Layout

| Path                             | Responsibility                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `app/layouts/`, `app/pages/`     | Shared layout and nine prerendered pages                                                |
| `app/components/`                | Homepage, shared project cards, navigation, and printable résumé document               |
| `app/assets/css/`                | Fonts, theme tokens, reusable styles, and A4 print rules                                |
| `content/en/`, `shared/content/` | Editorial records, schemas, case studies, and typed view selectors                      |
| `scripts/`                       | Content validation, Markdown compilation, PDF rendering, and static output verification |
| `public/`                        | Versioned assets copied into the static output                                          |
| `tests/unit/`, `tests/e2e/`      | Schema, browser behavior, and screenshot checks                                         |
| `.github/workflows/ci.yml`       | Read-only checks on pull requests and pushes to main                                    |
| `docs/design/reference/`         | Supplied, unmodified design exports                                                     |

## Workflow

1. Run `pnpm install --frozen-lockfile`. The postinstall hook runs `nuxt prepare` to generate build modules, TypeScript settings and ESLint configuration.
2. Install Chromium with `pnpm exec playwright install chromium` before the first generation. On a Linux machine missing browser libraries, use `pnpm exec playwright install --with-deps chromium`. Install Poppler’s `pdfinfo` and `pdftotext` for output verification.
3. Run `pnpm dev` for live editing, `pnpm content:check` for authoring checks, and `pnpm format` before linting.
4. Run `pnpm generate` to prerender the nine routes and generate `.output/public/resume.pdf` from the generated résumé page. The PDF uses Chromium and a temporary loopback-only server on an available port. Use the generated site to try the PDF download.
5. Run `pnpm preview:static` to browse `.output/public/`. Unknown paths return HTTP 404. Stop the preview before running `pnpm test:e2e`, which starts its own preview on port 4173.
6. Run `pnpm check` to reproduce CI locally. It lints, type-checks, validates content, runs unit tests, generates once, verifies the output, and runs both browser profiles. Run `git diff --check` before requesting review.

If ESLint cannot find `.nuxt/eslint.config.mjs`, run `pnpm exec nuxt prepare`. If Playwright cannot find its executable, rerun browser setup. A missing PDF after a build indicates generation failed. Check the browser setup and any reported page or resource errors. `pnpm verify:dist` uses Poppler to check the file signature, size, page count, extracted text and links. It also checks the generated HTML, local assets, fragments and HTTP status codes. The Playwright HTML report is available through `pnpm exec playwright show-report`.

## CI review artifacts

The CI job installs Chromium and Poppler before generating, then verifies and tests the same output. On successful pull-request runs it uploads `homepage-review` and `portfolio-content-review` for seven days. The latter includes the generated résumé PDF. Failure reports and available screenshots are retained for seven days.

To reproduce the captures after generating, run:

```sh
pnpm test:e2e --project=chromium homepage-visual.spec.ts portfolio-visual.spec.ts
```

Find the PNGs in `test-results/homepage-visual-*` and `test-results/portfolio-visual-*`. Captures use DPR 1, disabled motion, and exact 1348 × 925 desktop and 390 × 844 phone viewports in both themes. The suite also saves the homepage first viewport and a catalog empty state. Inspect the PDF in a viewer or use `pdftoppm -png -r 120 .output/public/resume.pdf resume-page` to review the printed layout.
