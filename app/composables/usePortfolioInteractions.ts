import type { InjectionKey } from 'vue'
import type { LayerMarker } from '#shared/content/schema'
import { certificationCatalogPath, journeyPath } from '#shared/content/paths'
import {
  restoreTheme,
  saveTheme,
  themeColors,
  themeKey,
  type Theme,
} from '#shared/content/interactions'

export type Overlay =
  | { kind: 'layer'; marker: LayerMarker; title: string }
  | { kind: 'project'; slug: string; title: string; path: string }
  | { kind: 'resume' | 'palette' | 'terminal' }

const key: InjectionKey<ReturnType<typeof providePortfolioInteractions>> =
  Symbol('portfolio interactions')

export function providePortfolioInteractions() {
  const router = useRouter()
  const route = useRoute()
  const ready = ref(false)
  const theme = ref<Theme>(
    restoreTheme(() =>
      import.meta.client && document.documentElement.classList.contains('light')
        ? 'light'
        : 'dark',
    ),
  )
  useHead(() => ({
    htmlAttrs: { class: theme.value },
    meta: [
      {
        name: 'theme-color',
        content: themeColors[theme.value],
        tagPriority: -20,
      },
    ],
  }))
  const overlay = shallowRef<Overlay>()
  const recall = ref<string[]>([])
  const site = useTemplateRef<HTMLElement>('site')
  const explicitAnchor = ref('')
  const anchorRevision = ref(0)
  let opener: HTMLElement | null = null
  let scrollPosition: { x: number; y: number } | undefined
  let closeMobile = () => {}
  let focusDestination: string | undefined
  let frame = 0
  let anchorLocation: string | undefined

  function selectAnchor(hash: string, repeated = false) {
    // Native hash events and router hooks can report the same transition.
    const currentLocation = window.location.href
    if (!repeated && currentLocation === anchorLocation) return
    anchorLocation = currentLocation
    explicitAnchor.value = hash
    anchorRevision.value++
  }

  function focusPage(hash: string) {
    const target = hash
      ? document.getElementById(hash.slice(1))
      : document.querySelector<HTMLElement>('main h1')
    if (!target) return
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView()
    selectAnchor(hash, true)
  }

  function show(next: Overlay, trigger: HTMLElement) {
    if (!ready.value || overlay.value) return
    closeMobile()
    opener = trigger
    scrollPosition = { x: window.scrollX, y: window.scrollY }
    overlay.value = next
    if (site.value) site.value.inert = true
    const root = document.documentElement
    const scrollbar = window.innerWidth - root.clientWidth
    if (scrollbar)
      root.style.setProperty('--portfolio-scrollbar-width', `${scrollbar}px`)
    root.classList.add('portfolio-modal-open')
  }

  function dismiss(reason: 'restore' | 'navigate' | 'history' = 'restore') {
    if (!overlay.value) return
    const dialog =
      document.querySelector<HTMLDialogElement>('#portfolio-dialog')
    if (dialog?.open) dialog.close()
    overlay.value = undefined
    document.documentElement.classList.remove('portfolio-modal-open')
    document.documentElement.style.removeProperty('--portfolio-scrollbar-width')
    if (site.value) site.value.inert = false
    if (reason === 'restore') {
      if (scrollPosition) window.scrollTo(scrollPosition.x, scrollPosition.y)
      const visibleOpener = opener?.getClientRects().length ? opener : null
      const fallback = document.querySelector<HTMLElement>(
        '#quick-access-trigger',
      )
      const returnTarget = visibleOpener || fallback
      returnTarget?.focus({ preventScroll: true })
    }
    opener = null
    scrollPosition = undefined
  }

  function openTerminal() {
    if (overlay.value?.kind === 'palette') overlay.value = { kind: 'terminal' }
  }

  async function navigate(href: string) {
    closeMobile()
    dismiss('navigate')
    const destination = router.resolve(href)
    focusDestination = destination.fullPath
    if (router.currentRoute.value.fullPath !== destination.fullPath) {
      const failure = await router.push(href)
      if (failure && focusDestination === destination.fullPath)
        focusDestination = undefined
    }
    scheduleFocus()
  }

  function scheduleFocus() {
    if (!import.meta.client || !focusDestination) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (focusDestination !== route.fullPath) return
      focusDestination = undefined
      focusPage(route.hash)
    })
  }
  watch(() => route.fullPath, scheduleFocus, { flush: 'post' })

  const stop = router.afterEach((to, from, failure) => {
    if (!import.meta.client || failure || to.fullPath === from.fullPath) return
    dismiss('history')
    closeMobile()
    recall.value = []
    selectAnchor(to.hash)
    const homeAnchor = to.path === '/' && from.path !== '/' && to.hash
    const journeyAnchor =
      from.path !== certificationCatalogPath &&
      to.path + to.hash === journeyPath
    if (!focusDestination && (homeAnchor || journeyAnchor)) {
      focusDestination = to.fullPath
    }
  })

  function historyChanged() {
    focusDestination = undefined
    dismiss('history')
    closeMobile()
    recall.value = []
    selectAnchor(location.hash)
  }

  function toggleTheme() {
    closeMobile()
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', theme.value === 'dark')
    document.documentElement.classList.toggle('light', theme.value === 'light')
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', themeColors[theme.value])
    saveTheme(theme.value, (value) => localStorage.setItem(themeKey, value))
  }

  function shortcut(event: KeyboardEvent) {
    if (
      event.key.toLowerCase() !== 'k' ||
      event.ctrlKey === event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      overlay.value
    )
      return
    const target = event.target
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest(
          'input, textarea, select, [role="textbox"], [role="combobox"]',
        ))
    )
      return
    const trigger = document.querySelector<HTMLElement>('#quick-access-trigger')
    if (!trigger) return
    event.preventDefault()
    show(
      { kind: 'palette' },
      target instanceof HTMLElement && target !== document.body
        ? target
        : trigger,
    )
  }

  onMounted(() => {
    selectAnchor(location.hash)
    ready.value = true
    window.addEventListener('keydown', shortcut)
    window.addEventListener('hashchange', historyChanged)
    window.addEventListener('popstate', historyChanged)
  })
  onBeforeUnmount(() => {
    stop()
    if (!import.meta.client) return
    dismiss('history')
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', shortcut)
    window.removeEventListener('hashchange', historyChanged)
    window.removeEventListener('popstate', historyChanged)
  })

  const interactions = {
    ready,
    theme,
    toggleTheme,
    overlay,
    show,
    dismiss,
    openTerminal,
    navigate,
    explicitAnchor,
    anchorRevision,
    recall,
    registerMenu(close: () => void) {
      closeMobile = close
    },
  }
  provide(key, interactions)
  return interactions
}

export function usePortfolioInteractions() {
  return inject(key)!
}
