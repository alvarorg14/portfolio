import { utcDay } from '#shared/content/certifications'

export function useCertificationDate(buildDate: string) {
  const asOf = ref(buildDate)
  let timer: ReturnType<typeof setTimeout>

  function update() {
    clearTimeout(timer)
    const now = new Date()
    asOf.value = utcDay(now)
    const nextDay = Date.parse(asOf.value + 'T00:00:00Z') + 86_400_000
    timer = setTimeout(update, nextDay - now.getTime())
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') update()
  }

  onMounted(() => {
    update()
    document.addEventListener('visibilitychange', onVisibilityChange)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    if (import.meta.client)
      document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return asOf
}
