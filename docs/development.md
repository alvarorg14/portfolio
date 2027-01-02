# Development

Start with the exact Node.js and pnpm versions in the [README](../README.md). Run commands from the repository root. Setup uses the dependency registry and Playwright's browser distribution.

## Layout

| Path                             | Responsibility                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `app/layouts/`, `app/pages/`     | Shared layout and prerendered pages                                                     |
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
2. Install the three browser engines with `pnpm exec playwright install --with-deps chromium firefox webkit`. Install Poppler’s `pdfinfo`, `pdftotext` and `pdftoppm` for output verification and review.
3. Run `pnpm dev` for live editing, `pnpm content:check` for authoring checks, and `pnpm format` before linting.
4. Run `pnpm generate` to prerender the validated routes and generate `.output/public/resume.pdf` from the generated résumé page. The PDF uses Chromium and a temporary loopback-only server on an available port. Use the generated site to try the PDF download.
5. Run `pnpm preview:static` to browse `.output/public/`. Unknown paths return HTTP 404. Stop the preview before running `pnpm test:e2e`, which starts its own preview on port 4173.
6. Run `pnpm check` to reproduce CI locally. It lints, type-checks, validates content, runs unit tests, generates once, verifies the output, then runs Chromium in desktop and Pixel 7 profiles, focused Firefox and mobile WebKit journeys, accessibility, visual and CSP checks, Lighthouse and archive verification. Run `git diff --check` before requesting review.

If ESLint cannot find `.nuxt/eslint.config.mjs`, run `pnpm exec nuxt prepare`. If Playwright cannot find its executable, rerun browser setup. A missing PDF after a build indicates generation failed. Check the browser setup and any reported page or resource errors. `pnpm verify:dist` uses Poppler to check the file signature, size, page count, extracted text and links. It also checks the generated HTML, local assets, fragments and HTTP status codes. The Playwright HTML report is available through `pnpm exec playwright show-report`.

## CI review artifacts

The CI job installs all three Playwright engines and Poppler before generating, then verifies and tests the same output. On successful pull-request runs it uploads `homepage-review`, `portfolio-content-review` and `portfolio-interactions-review` for seven days. The homepage artifact includes the updated About section. The content artifact includes the About page, résumé PDF, career and education indexes and their six detail pages. The interactions artifact includes screenshots and axe-core reports for open dialogs. Failure reports and available screenshots are retained for seven days.

To reproduce the captures after generating, run:

```sh
pnpm test:e2e --project=chromium homepage-visual.spec.ts portfolio-visual.spec.ts portfolio-interactions-visual.spec.ts
pnpm test:a11y
```

Find the PNGs in `test-results/homepage-visual-*` and `test-results/portfolio-visual-*` and `test-results/portfolio-interactions-vis*`. Captures use DPR 1, disabled motion, and exact 1348 × 925 desktop and 390 × 844 phone viewports in both themes. The suite also saves the homepage first viewport and a catalog empty state. Inspect the PDF in a viewer or use `pdftoppm -png -r 120 .output/public/resume.pdf resume-page` to review the printed layout.

## Interaction checks

Open Quick access from any route with **Ctrl+K** or **⌘K** when focus is outside editable controls. Use the arrow keys to select a result, Enter to activate it, and Escape to dismiss. The palette and terminal share one dialog. Project and résumé previews preserve ordinary links, including modified clicks and open-in-new-tab. In a script-free browser, All projects goes straight to the catalog and the native mobile disclosure stays available.

Search for **About**, **Bio**, **Biography**, or **My story** to open the About page. The homepage’s **Read my full story** link and the article’s back link work with scripts disabled. The browser suite covers both navigation paths, the case-study links, and heading focus on ordinary activation after hydration.

The site stores explicit theme choices under `portfolio.theme`. Clear that key to verify the default dark visit. The head script applies the saved value before hydration, and a blocked read or write still allows theme changes for the current site session.

The terminal accepts the following local commands. Spaces and letter case are flexible. Up and Down recall input on the current page, Enter or Run submits it, `clear` resets the transcript, and `exit` returns focus to the opener. No commands or transcripts are persisted or sent over the network. The browser only navigates to a result after the visitor chooses its link.

| Command                                                                                                 | Output                                                                            |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `help`, `whoami`, `about`, `contact`                                                                    | Usage, public profile with a story link, and public contact links                 |
| `experience`, `education`, `skills`, `certifications`                                                   | Linked roles and degrees, grouped skills and links to credentials and the journey |
| `projects`, `projects --filter <technology>`                                                            | All projects or matches for a complete technology tag, including multiword tags   |
| `kubectl get projects`, `kubectl get experience`, `kubectl get education`, `kubectl get certifications` | Aliases for the corresponding lists                                               |
| `kubectl describe project <slug>`                                                                       | Summary, technologies and the case-study link                                     |
| `kubectl get skills -o yaml`                                                                            | Grouped skills as selectable YAML                                                 |
| `clear`, `exit`                                                                                         | Clear the transcript or close the dialog                                          |

The [production readiness guide](production-readiness.md) documents the full quality suite, screenshot baselines, artifact locations, and isolated GitHub maintenance.
