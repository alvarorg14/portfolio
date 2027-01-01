# Álvaro Rodríguez González · Portfolio

A static Nuxt 4 portfolio for [alvarorg.com](https://alvarorg.com/). It includes a searchable catalog, six engineering case studies, professional experience, education, and an HTML résumé with a downloadable PDF. The public pages and links work without JavaScript.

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

Install the locked Chromium browser before generation. On Linux systems missing Chromium libraries, run `pnpm exec playwright install --with-deps chromium`. Install Poppler’s `pdfinfo` and `pdftotext` commands for the output checks. They are available in `poppler-utils` on Ubuntu and `poppler` in Homebrew.

```sh
pnpm exec playwright install chromium
pnpm check
git diff --check
```

`pnpm check` validates the content, builds the nine HTML pages and PDF, verifies their output, then runs browser tests against those bytes. Run `pnpm generate` for generation alone and `pnpm preview:static` to browse the result at [127.0.0.1:4173](http://127.0.0.1:4173/). The résumé download is available from the generated site. Stop the preview before running `pnpm test:e2e`, which starts its own server on that port.

## Project documentation

- [Development](docs/development.md) covers the project layout, CI, and troubleshooting.
- [Design system and asset provenance](docs/design.md) documents the tokens, theme scopes, and local assets.
- [Content model](docs/content.md) describes how to update career facts and add case studies.
- [AGENTS.md](AGENTS.md) defines contributor and agent instructions.
