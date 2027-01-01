import metadata from '#build/page-metadata'
import {
  scriptJson,
  socialImage,
  type PageMetadata,
} from '#shared/content/production'

export function usePageMetadata() {
  const router = useRouter()
  const error = useError()
  const pages: Record<string, PageMetadata> = metadata.pages
  const image = new URL(socialImage.path, metadata.origin).href

  useHead(() => {
    const path = router.currentRoute.value.path
    const page = !error.value && Object.hasOwn(pages, path) && pages[path]
    if (!page) return {}
    const { title, description, structuredData } = page
    const canonical = new URL(path, metadata.origin).href
    return {
      title,
      link: [{ rel: 'canonical', href: canonical }],
      meta: [
        { name: 'description', content: description },
        ...Object.entries({
          title,
          description,
          type: 'website',
          url: canonical,
          image,
          'image:width': String(socialImage.width),
          'image:height': String(socialImage.height),
          'image:alt': socialImage.alt,
        }).map(([name, content]) => ({ property: 'og:' + name, content })),
        ...Object.entries({
          card: 'summary_large_image',
          title,
          description,
          image,
          'image:alt': socialImage.alt,
        }).map(([name, content]) => ({ name: 'twitter:' + name, content })),
      ],
      script: structuredData
        ? [
            {
              key: 'page-structured-data',
              type: 'application/ld+json',
              innerHTML: scriptJson({
                '@context': 'https://schema.org',
                ...structuredData,
              }),
            },
          ]
        : [],
    }
  })
}
