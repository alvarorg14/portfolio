# Álvaro Rodríguez González · Portfolio

A static Nuxt 4 portfolio for [alvarorg.com](https://alvarorg.com/). The homepage presents featured projects, experience, education, and public contact links. It is generated from local content and works without JavaScript.

## Getting started

Use Node.js **24.24.0** from [`.node-version`](.node-version) and pnpm **12.31.0** from [`package.json`](package.json). For example, with `nvm` installed:

```sh
nvm install "$(cat .node-version)"
npm install --global pnpm@12.31.0
pnpm install --frozen-lockfile
pnpm dev
```

Open [the dev site](http://localhost:3000/). The first dependency install requires registry access. Site generation and the generated pages use repository files and installed packages without GitHub or Cloudflare credentials.

## Checks and static preview

```sh
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm generate
pnpm preview:static
```

`pnpm generate` writes the static site to `.output/public/`. Open [the static preview](http://127.0.0.1:4173/) to inspect it. Stop the preview before running `pnpm test:e2e`, which starts its own server on that port.

Install Playwright Chromium with `pnpm exec playwright install chromium`. On Linux CI or an environment missing browser libraries, use `pnpm exec playwright install --with-deps chromium`. Then run `pnpm test:e2e` against the generated site, or run `pnpm check` to execute all local and browser checks in sequence.

## Project documentation

- [Development](docs/development.md) covers the project layout, CI, and troubleshooting.
- [Design system and asset provenance](docs/design.md) documents the tokens, theme scopes, and local assets.
- [Content model](docs/content.md) describes the structured data contracts.
- [AGENTS.md](AGENTS.md) defines contributor and agent instructions.
