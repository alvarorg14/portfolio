export async function useBackgroundDetail<T>(
  available: Record<string, (() => Promise<T>) | undefined>,
  canonicalPath: (id: string) => string,
) {
  const route = useRoute()
  const retry = useState<string>('route-retry', () => '')
  const slug = route.params.slug
  const path = route.path
  const load =
    typeof slug === 'string' &&
    Object.hasOwn(available, slug) &&
    path === canonicalPath(slug)
      ? available[slug]
      : undefined
  if (!load) throw createError({ statusCode: 404, fatal: true })

  return load().catch((error: unknown) => {
    if (import.meta.server) throw error
    retry.value = path
    throw createError({ statusCode: 503, fatal: true })
  })
}
