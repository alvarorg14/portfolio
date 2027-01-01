export default defineNuxtPlugin((app) => {
  const router = useRouter()
  const retry = useState<string>('route-retry', () => '')
  let chunkError: unknown
  router.beforeEach(() => {
    chunkError = undefined
  })
  app.hook('app:chunkError', ({ error }) => {
    chunkError = error
  })
  router.onError((error, destination) => {
    if (error !== chunkError) return
    retry.value = destination.fullPath
    app.runWithContext(() => showError({ statusCode: 503, fatal: true }))
  })
})
