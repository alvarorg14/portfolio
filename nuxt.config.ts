export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui'],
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
      htmlAttrs: { lang: 'en', class: 'dark' },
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
