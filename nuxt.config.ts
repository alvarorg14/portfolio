import { addTemplate } from 'nuxt/kit'
import { loadContent } from './scripts/content.ts'

const {
  identity,
  homepage,
  catalog,
  resume,
  previews,
  layers,
  details,
  routes,
} = loadContent()

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    function portfolioData() {
      const templates = [
        ['identity', identity, "PortfolioViews['identity']"],
        ['homepage', homepage, 'Homepage'],
        ['catalog', catalog, "PortfolioViews['catalog']"],
        ['resume', resume, 'Resume'],
        ['project-previews', previews, 'ProjectPreview[]'],
        ['layers', layers, 'Layer[]'],
        [
          'layer-labels',
          layers.map(({ marker, title }) => ({ marker, title })),
          'LayerLabel[]',
        ],
        ...details.map((detail) => [
          `case-${detail.slug}`,
          detail,
          'ProjectDetail',
        ]),
      ] as const
      for (const [name, data, type] of templates) {
        addTemplate({
          filename: `${name}.ts`,
          write: true,
          getContents: () =>
            `export default ${JSON.stringify(data)} satisfies import('#shared/content/views').${type}\n`,
        })
      }
      addTemplate({
        filename: 'case-loaders.ts',
        write: true,
        getContents: () =>
          `export default {\n${details.map(({ slug }) => `  ${JSON.stringify(slug)}: () => import('./case-${slug}').then((module) => module.default),`).join('\n')}\n} satisfies Record<string, () => Promise<import('#shared/content/views').ProjectDetail>>\n`,
      })
    },
  ],
  watch: ['content/en/**/*.json', 'content/en/projects/*.md'],
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  ssr: true,
  typescript: { strict: true },

  ui: {
    fonts: false,
    colorMode: false,
  },
  icon: {
    provider: 'none',
    fallbackToApi: false,
    clientBundle: { scan: true },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      viewport:
        'width=device-width, initial-scale=1, interactive-widget=resizes-content',
      script: [{ src: '/theme.js', tagPosition: 'head', tagPriority: -19 }],
      link: [
        { rel: 'icon', href: '/images/monogram.svg', type: 'image/svg+xml' },
        {
          rel: 'preload',
          href: '/fonts/inter-latin-variable.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      ],
    },
  },

  nitro: {
    prerender: {
      crawlLinks: false,
      failOnError: true,
      routes,
      ignore: ['/200.html'],
    },
  },
})
