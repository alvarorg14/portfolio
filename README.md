# Álvaro Rodríguez González · Portfolio

A static Nuxt 4 portfolio for [alvarorg.com](https://alvarorg.com/). It includes a personal About page, a searchable project catalog, six engineering case studies, experience and education catalogs, certifications, and an HTML résumé with a downloadable PDF. The public pages and links work without JavaScript.

## Getting started

Use Node.js **24.24.0** from [`.node-version`](.node-version) and pnpm **12.31.0** from [`package.json`](package.json). With nvm installed:

```sh
nvm install "$(cat .node-version)"
npm install --global pnpm@12.31.0
pnpm install --frozen-lockfile
pnpm dev
```

Open [the dev site](http://localhost:3000/). After setup, the site builds from local files and packages without GitHub or Cloudflare credentials.

## Checks and static preview

Install the locked Chromium, Firefox and WebKit browsers and Poppler’s `pdfinfo`, `pdftotext` and `pdftoppm` commands. On Ubuntu, Poppler is available in `poppler-utils`.

```sh
pnpm exec playwright install --with-deps chromium firefox webkit
pnpm check
git diff --check
```

`pnpm check` builds twenty canonical pages in the current dataset, a branded 404 and the PDF, then verifies them through HTTP, browser and accessibility journeys, visual comparisons, Lighthouse and a checked archive round trip. Use `pnpm generate` and `pnpm preview:static` for local review at [127.0.0.1:4173](http://127.0.0.1:4173/).

## Project documentation

- [Development](docs/development.md) covers the project layout, CI, and troubleshooting.
- [Design system and asset provenance](docs/design.md) documents the tokens, theme scopes, and local assets.
- [Content model](docs/content.md) describes how to update career facts and add case studies.
- [AGENTS.md](AGENTS.md) defines contributor and agent instructions.
- [Production readiness](docs/production-readiness.md) covers snapshot maintenance, security policy, static archives and quality evidence.
- [Cloudflare deployment](docs/deployment.md) covers credential-free dry runs, PR previews, production activation and rollback.
