import { existsSync } from 'node:fs'
import { addTemplate } from 'nuxt/kit'
import homepageContent from './content/en/homepage.json'
import { homepageSchema } from './shared/content/schema'

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    function homepageData() {
      addTemplate({
        filename: 'homepage.ts',
        write: true,
        getContents: () => {
          const homepage = homepageSchema.parse(homepageContent)
          const assets = [
            homepage.profile.avatarPath,
            ...homepage.projects.map(
              ({ illustrationKey }) =>
                `/images/projects/${illustrationKey}.svg`,
            ),
          ]
          for (const asset of assets) {
            if (!existsSync(new URL(`./public${asset}`, import.meta.url))) {
              throw new Error(`Missing homepage asset: ${asset}`)
            }
          }
          return `export default ${JSON.stringify(homepage)} satisfies import('#shared/content/schema').Homepage\n`
        },
      })
    },
  ],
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
      routes: ['/'],
      ignore: ['/200.html'],
    },
  },
})
