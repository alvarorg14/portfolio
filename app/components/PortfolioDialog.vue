<script setup lang="ts">
import type { Component } from 'vue'
import type { Overlay } from '~/composables/usePortfolioInteractions'
import { primaryActivation } from '#shared/content/interactions'

const { overlay, dismiss, navigate } = usePortfolioInteractions()
const dialog = useTemplateRef('dialog')
const heading = useTemplateRef('heading')
const panel = useTemplateRef('panel')
const view = shallowRef<Component>()
const failed = ref(false)
const retried = ref(false)
let backdropPointer: number | undefined
let revision = 0

const loaders = {
  layer: () => import('./dialogs/LayerQuickView.vue'),
  project: () => import('./dialogs/ProjectQuickView.vue'),
  resume: () => import('./dialogs/ResumeQuickView.vue'),
  palette: () => import('./dialogs/QuickAccess.vue'),
  terminal: () => import('./dialogs/PortfolioTerminal.vue'),
}

const label = computed(() => {
  const active = overlay.value
  if (!active) return ''
  if ('title' in active) return active.title
  return {
    resume: 'Résumé',
    palette: 'Quick access',
    terminal: 'Portfolio terminal',
  }[active.kind]
})
const fallback = computed(() => {
  const active = overlay.value
  if (active?.kind === 'project')
    return { path: active.path, label: 'Read case study' }
  if (active?.kind === 'resume')
    return { path: '/resume/', label: 'Open full résumé' }
  return undefined
})

async function load(active: Overlay) {
  const id = ++revision
  try {
    const module = await loaders[active.kind]()
    if (id !== revision || overlay.value !== active) return
    failed.value = false
    view.value = module.default
    await nextTick()
    if (
      id === revision &&
      overlay.value === active &&
      document.activeElement === heading.value
    ) {
      panel.value?.querySelector<HTMLElement>('[data-dialog-input]')?.focus()
    }
  } catch {
    if (id === revision && overlay.value === active) failed.value = true
  }
}

function retry() {
  if (overlay.value) {
    heading.value?.focus({ preventScroll: true })
    failed.value = false
    retried.value = true
    void load(overlay.value)
  }
}

function fitVisualViewport() {
  const viewport = window.visualViewport
  const modal = dialog.value
  if (!viewport || !modal) return
  if (
    viewport.height === window.innerHeight &&
    viewport.width === window.innerWidth &&
    viewport.offsetTop === 0 &&
    viewport.offsetLeft === 0
  ) {
    modal.removeAttribute('style')
  } else {
    modal.style.setProperty('--dialog-visible-height', `${viewport.height}px`)
    modal.style.setProperty('--dialog-visible-width', `${viewport.width}px`)
    modal.style.setProperty(
      '--dialog-center-y',
      `${viewport.offsetTop + viewport.height / 2}px`,
    )
    modal.style.setProperty(
      '--dialog-center-x',
      `${viewport.offsetLeft + viewport.width / 2}px`,
    )
  }

  const active = document.activeElement
  const content = panel.value
  if (!active?.matches('[data-dialog-input]') || !content?.contains(active))
    return
  const field = active.getBoundingClientRect()
  const bounds = content.getBoundingClientRect()
  if (field.bottom + 6 > bounds.bottom)
    content.scrollTop += field.bottom + 6 - bounds.bottom
  else if (field.top - 6 < bounds.top)
    content.scrollTop += field.top - 6 - bounds.top
}

function stopViewportTracking() {
  if (!import.meta.client) return
  window.visualViewport?.removeEventListener('resize', fitVisualViewport)
  window.visualViewport?.removeEventListener('scroll', fitVisualViewport)
  dialog.value?.removeAttribute('style')
}

watch(overlay, async (active) => {
  revision++
  view.value = undefined
  failed.value = false
  retried.value = false
  backdropPointer = undefined
  if (!active) {
    stopViewportTracking()
    return
  }
  await nextTick()
  if (overlay.value !== active || !dialog.value) return
  if (!dialog.value.open) {
    dialog.value.showModal()
    window.visualViewport?.addEventListener('resize', fitVisualViewport)
    window.visualViewport?.addEventListener('scroll', fitVisualViewport)
  }
  fitVisualViewport()
  heading.value?.focus({ preventScroll: true })
  if (panel.value) panel.value.scrollTop = 0
  void load(active)
})

function onBackdrop(event: PointerEvent) {
  if (event.target !== dialog.value || !dialog.value) return false
  const { top, bottom, left, right } = dialog.value.getBoundingClientRect()
  return (
    event.clientY < top ||
    event.clientY > bottom ||
    event.clientX < left ||
    event.clientX > right
  )
}

function backdropDown(event: PointerEvent) {
  backdropPointer =
    event.button === 0 && onBackdrop(event) ? event.pointerId : undefined
}

function backdropUp(event: PointerEvent) {
  const samePointer = event.pointerId === backdropPointer
  backdropPointer = undefined
  if (samePointer && onBackdrop(event)) dismiss()
}

function reloadPage() {
  window.location.reload()
}

function containTab(event: KeyboardEvent) {
  if (event.key !== 'Tab' || event.defaultPrevented) return
  const stops = [
    ...(dialog.value?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
    ) ?? []),
  ].filter(
    (element) => element.tabIndex >= 0 && element.getClientRects().length,
  )
  const first = stops[0]
  const last = stops.at(-1)
  if (
    event.shiftKey &&
    (document.activeElement === first ||
      document.activeElement === heading.value)
  ) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function followFallback(event: MouseEvent) {
  if (!fallback.value || !primaryActivation(event)) return
  event.preventDefault()
  void navigate(fallback.value.path)
}

onBeforeUnmount(() => {
  revision++
  stopViewportTracking()
})
</script>

<template>
  <dialog
    id="portfolio-dialog"
    ref="dialog"
    class="portfolio-dialog"
    :data-view="overlay?.kind"
    aria-labelledby="dialog-heading"
    aria-modal="true"
    @cancel.prevent="dismiss()"
    @keydown="containTab"
    @pointerdown="backdropDown"
    @pointerup="backdropUp"
    @pointercancel="backdropPointer = undefined"
  >
    <div class="dialog-shell">
      <header class="dialog-header">
        <h2
          id="dialog-heading"
          ref="heading"
          class="portfolio-heading"
          tabindex="-1"
        >
          {{ label }}
        </h2>
        <button
          class="portfolio-text-link dialog-close"
          type="button"
          @click="dismiss()"
        >
          <UIcon name="lucide:x" aria-hidden="true" />
          Close
        </button>
      </header>
      <div ref="panel" class="dialog-content">
        <component :is="view" v-if="view && overlay" :selection="overlay" />
        <div v-else-if="failed">
          <p role="status">This view could not load.</p>
          <div class="dialog-actions">
            <button
              v-if="!retried"
              type="button"
              class="portfolio-text-link"
              @click="retry"
            >
              Try again
            </button>
            <a
              v-if="fallback"
              :href="fallback.path"
              class="portfolio-text-link"
              @click="followFallback"
            >
              {{ fallback.label }}
            </a>
            <button
              v-else-if="retried"
              type="button"
              class="portfolio-text-link"
              @click="reloadPage"
            >
              Reload page
            </button>
          </div>
        </div>
        <p v-else-if="overlay" role="status">Loading…</p>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.portfolio-dialog {
  position: fixed;
  inset: auto;
  inset-block-start: var(--dialog-center-y, 50%);
  inset-inline-start: var(--dialog-center-x, 50%);
  transform: translate(-50%, -50%);
  width: min(
    var(--portfolio-dialog-width),
    calc(var(--dialog-visible-width, 100%) - var(--portfolio-dialog-gutters))
  );
  max-width: none;
  max-height: calc(
    var(--dialog-visible-height, 100dvh) - var(--portfolio-dialog-gutters) -
      env(safe-area-inset-top) - env(safe-area-inset-bottom)
  );
  overflow: hidden;
  border: 1px solid var(--portfolio-field-outline);
  border-radius: var(--portfolio-card-radius);
  background: var(--portfolio-surface);
  color: var(--portfolio-text);
}
.portfolio-dialog::backdrop {
  background: var(--portfolio-backdrop);
}
.portfolio-dialog[data-view='project'] {
  --portfolio-dialog-width: 44rem;
}
.portfolio-dialog[data-view='terminal'] {
  --portfolio-dialog-width: 48rem;
}
.portfolio-dialog[data-view='resume'] {
  --portfolio-dialog-width: 56rem;
}
.dialog-shell {
  display: flex;
  max-height: inherit;
  flex-direction: column;
  overflow: hidden;
}
.dialog-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.55rem var(--portfolio-dialog-padding);
  border-block-end: 1px solid var(--portfolio-divider);
}
.dialog-header h2 {
  font-size: clamp(1.2rem, 3.5vw, 1.65rem);
  overflow-wrap: anywhere;
}
.dialog-close {
  flex: none;
}
.dialog-content {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: var(--portfolio-dialog-padding);
}
@media print {
  .portfolio-dialog {
    display: none;
  }
}
</style>
