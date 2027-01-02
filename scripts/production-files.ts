import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { errorContent, socialImage } from '../shared/content/production.ts'
import { loadContent } from './content.ts'
import { attr, escapeHtml, htmlElements } from './html.ts'
import { output } from './static-server.ts'

export async function writeDiscoveryAndError() {
  const { identity, routes } = loadContent()
  const xml = routes
    .map(
      (path) =>
        `  <url><loc>${escapeHtml(new URL(path, identity.siteUrl).href)}</loc></url>`,
    )
    .join('\n')
  await writeFile(
    join(output, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xml}\n</urlset>\n`,
  )
  await writeFile(
    join(output, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', identity.siteUrl).href}\n`,
  )
  const home = htmlElements(await readFile(join(output, 'index.html'), 'utf8'))
  const stylesheet = home
    .map((element) => attr(element, 'href'))
    .find((href) => href && /^\/_nuxt\/entry\.[\w-]+\.css$/.test(href))
  assert(stylesheet, 'Expected the Nuxt entry stylesheet for the error page.')
  await writeFile(
    join(output, '404.html'),
    `<!doctype html>
<html lang="en" class="dark">
<head>
  <meta charset="utf-8">
  <meta name="theme-color" content="#090c12">
  <script src="/theme.js"></script>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${errorContent.title}</title>
  <link rel="icon" href="/favicon.png" sizes="32x32" type="image/png">
  <link rel="icon" href="/images/monogram.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${stylesheet}">
</head>
<body>
  <main class="portfolio-container portfolio-error">
    <img src="/images/monogram.svg" width="54" height="32" alt="">
    <h1 class="portfolio-display">${errorContent.title}</h1>
    <p class="portfolio-page-intro">${errorContent.description}</p>
    <nav aria-label="Recovery options">
      <a href="/" class="portfolio-button portfolio-button--secondary">Home</a>
      <a href="/projects/" class="portfolio-button portfolio-button--secondary">View projects</a>
    </nav>
  </main>
</body>
</html>
`,
  )
}

export async function renderSharingAssets(page: Page, origin: string) {
  const { homepage } = loadContent()
  await page.setViewportSize({
    width: socialImage.width,
    height: socialImage.height,
  })
  const artworkUrl = `${origin}/social-card`
  await page.route(
    artworkUrl,
    (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html>
    <html lang="en"><meta charset="utf-8"><style>
    @font-face { font-family: Inter; src: url('/fonts/inter-latin-variable.woff2'); font-weight: 100 900 }
    * { box-sizing: border-box }
    body { margin: 0; color-scheme: dark; background: #090c12; color: #f4f6fb; font-family: Inter, sans-serif }
    main { height: 630px; display: grid; align-content: center; padding-inline: 86px; position: relative; overflow: hidden }
    .stack { position: absolute; width: 700px; top: 36px; right: -115px; z-index: -1 }
    .glow { position: absolute; inset: 0; background: radial-gradient(ellipse at 75% 48%, #172f5d 0%, transparent 58%); z-index: -2 }
    h1 { margin: 26px 0 0; font-size: 64px; line-height: 1.05; letter-spacing: -.05em; font-weight: 670 }
    h1 span { color: #77aaff }
    p { margin: 22px 0 0; color: #a6afc0; font-size: 28px }
    </style>
    <main>
      <div class="glow"></div>
      <img class="stack" src="/images/platform-stack.svg" alt="">
      <img src="/images/monogram.svg" width="70" height="42" alt="">
      <h1>${escapeHtml(homepage.profile.headline[0])}<br><span>${escapeHtml(homepage.profile.headline[1])}</span></h1>
      <p>${escapeHtml(homepage.profile.displayName)}</p>
    </main>`,
      }),
    { times: 1 },
  )
  await page.goto(artworkUrl)
  await page.evaluate(async () => {
    const inter = await document.fonts.load('670 64px Inter')
    if (!inter.length || inter.some((font) => font.status !== 'loaded'))
      throw new Error(
        'The bundled Inter font did not load for the social image.',
      )
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
  })
  await page.screenshot({
    path: join(output, socialImage.path.slice(1)),
    animations: 'disabled',
  })
  await page.setViewportSize({ width: 32, height: 32 })
  await page.setContent(`<!doctype html><base href="${origin}/"><style>
    body { margin: 0; background: #090c12; display: grid; place-items: center; min-height: 100vh }
  </style><img src="/images/monogram.svg" width="28" alt="">`)
  await page
    .locator('img')
    .evaluate((image: HTMLImageElement) => image.decode())
  await page.screenshot({ path: join(output, 'favicon.png') })
}
