import { defineConfig } from 'cf/config'

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: 'portfolio',
    compatibilityDate: '2026-07-18',
    workersDev: true,
    previewUrls: true,
    ...(!isPreview && { domains: ['alvarorg.com'] }),
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
    },
  },
}))
