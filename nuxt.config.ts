import { addTemplate } from 'nuxt/kit'
import { selectPageMetadata } from './shared/content/production.ts'
import { loadContent, snapshotPath } from './scripts/content.ts'
import { readStackGeometry } from './scripts/platform-stack.ts'

const content = loadContent()
const {
  identity,
  homepage,
  catalog,
  resume,
  previews,
  layers,
  details,
  certificationCards,
  certificationDetails,
  journey,
  backgroundLinks,
  experience,
  education,
  about,
  roleDetails,
  degreeDetails,
  routes,
} = content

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
        ['background-links', backgroundLinks, 'BackgroundLinks'],
        ['certification-links', resume.certifications, 'CertificationLink[]'],
        ['certification-cards', certificationCards, 'CertificationCard[]'],
        ['certification-journey', journey, 'CertificationJourney'],
        ...certificationDetails.map((detail) => [
          `credential-${detail.id}`,
          detail,
          'CertificationDetail',
        ]),
        ['project-previews', previews, 'ProjectPreview[]'],
        ['layers', layers, 'Layer[]'],
        [
          'layer-labels',
          layers.map(({ marker, title, shortTitle, technologies }) => ({
            marker,
            title,
            shortTitle,
            technologies,
          })),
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
      for (const [name, data, type] of [
        ['experience-catalog', experience, 'ExperienceCatalog'],
        ['education-catalog', education, 'EducationCatalog'],
        ...roleDetails.map((detail) => [
          `role-${detail.id}`,
          detail,
          'RoleDetail',
        ]),
        ...degreeDetails.map((detail) => [
          `degree-${detail.id}`,
          detail,
          'DegreeDetail',
        ]),
      ] as const) {
        addTemplate({
          filename: `${name}.ts`,
          write: true,
          getContents: () =>
            `export default ${JSON.stringify(data)} satisfies import('#shared/content/background').${type}\n`,
        })
      }
      for (const [kind, records, type] of [
        ['role', roleDetails, 'RoleDetail'],
        ['degree', degreeDetails, 'DegreeDetail'],
      ] as const) {
        addTemplate({
          filename: `${kind}-loaders.ts`,
          write: true,
          getContents: () =>
            `export default {\n${records.map(({ id }) => `  ${JSON.stringify(id)}: () => import('./${kind}-${id}').then((module) => module.default),`).join('\n')}\n} satisfies Record<string, () => Promise<import('#shared/content/background').${type}>>\n`,
        })
      }
      addTemplate({
        filename: 'stack-geometry.ts',
        write: true,
        getContents: () =>
          `export default ${JSON.stringify(readStackGeometry())} as const\n`,
      })
      addTemplate({
        filename: 'about.ts',
        write: true,
        getContents: () =>
          `export default ${JSON.stringify(about)} satisfies import('#shared/content/about').AboutPage\n`,
      })
      addTemplate({
        filename: 'page-metadata.ts',
        write: true,
        getContents: () =>
          `export default ${JSON.stringify(selectPageMetadata(content))} satisfies ReturnType<typeof import('#shared/content/production').selectPageMetadata>\n`,
      })
      addTemplate({
        filename: 'case-loaders.ts',
        write: true,
        getContents: () =>
          `export default {\n${details.map(({ slug }) => `  ${JSON.stringify(slug)}: () => import('./case-${slug}').then((module) => module.default),`).join('\n')}\n} satisfies Record<string, () => Promise<import('#shared/content/views').ProjectDetail>>\n`,
      })
      addTemplate({
        filename: 'certification-loaders.ts',
        write: true,
        getContents: () =>
          `export default {\n${certificationDetails.map(({ id }) => `  ${JSON.stringify(id)}: () => import('./credential-${id}').then((module) => module.default),`).join('\n')}\n} satisfies Record<string, () => Promise<import('#shared/content/views').CertificationDetail>>\n`,
      })
    },
  ],
  watch: [
    'content/en/**/*.json',
    'content/en/projects/*.md',
    'public/images/platform-stack.svg',
    'public/images/certifications/*.svg',
    'public/documents/certifications/*.pdf',
    snapshotPath,
  ],
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  experimental: { emitRouteChunkError: 'manual' },
  ssr: true,
  typescript: { strict: true },

  ui: {
    fonts: false,
    colorMode: false,
  },
  icon: {
    mode: 'svg',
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
        {
          rel: 'icon',
          href: '/favicon.png',
          type: 'image/png',
          sizes: '32x32',
        },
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
