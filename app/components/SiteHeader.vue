<script setup lang="ts">
import identity from '#build/identity'
import { primaryActivation } from '#shared/content/interactions'
import {
  aboutPath,
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
} from '#shared/content/paths'

const route = useRoute()
const {
  ready,
  theme,
  toggleTheme,
  show,
  registerMenu,
  navigate,
  explicitAnchor,
  anchorRevision,
} = usePortfolioInteractions()
const isHome = computed(() => route.path === '/')
const sections = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'projects', label: 'Projects', path: '/projects/' },
  { id: 'experience', label: 'Experience', path: experienceCatalogPath },
  {
    id: 'certifications',
    label: 'Certifications',
    path: certificationCatalogPath,
  },
  { id: 'education', label: 'Education', path: educationCatalogPath },
  { id: 'about', label: 'About', path: aboutPath },
]
const tracked = [
  ['projects', 'projects'],
  ...(identity.hasContributions ? [['open-source', 'projects'] as const] : []),
  ['experience', 'experience'],
  ['certifications', 'certifications'],
  ['education', 'education'],
  ['about', 'about'],
  ['contact', 'about'],
] as const
const active = ref('home')
const shortcutHint = ref('Ctrl K')
const navigation = useTemplateRef('navigation')
const disclosure = useTemplateRef('disclosure')
const summary = useTemplateRef('summary')
let frame = 0
let anchorPinned = false

function current(id: string) {
  if (isHome.value) return active.value === id ? 'location' : undefined
  if (id === 'about')
    return route.path === aboutPath || route.path === aboutPath.slice(0, -1)
      ? 'page'
      : undefined
  const path = sections.find((section) => section.id === id)?.path
  if (
    path &&
    path !== '/' &&
    !path.includes('#') &&
    (route.path.startsWith(path) || route.path === path.slice(0, -1))
  )
    return 'page'
}

function closeMenu() {
  if (disclosure.value?.open) disclosure.value.open = false
}

function escapeMenu(event: KeyboardEvent) {
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    !disclosure.value?.open
  )
    return
  event.preventDefault()
  closeMenu()
  summary.value?.focus()
}

function outsideMenu(event: MouseEvent) {
  if (
    event.target instanceof Node &&
    !disclosure.value?.contains(event.target) &&
    !navigation.value?.contains(event.target)
  )
    closeMenu()
}

function followLink(event: MouseEvent) {
  if (!ready.value || !primaryActivation(event)) return
  const anchor = event.currentTarget as HTMLAnchorElement
  event.preventDefault()
  void navigate(anchor.pathname + anchor.search + anchor.hash)
}

function measure() {
  if (!isHome.value || anchorPinned) return
  if (scrollY <= 1) {
    active.value = 'home'
    return
  }
  if (
    Math.ceil(scrollY + innerHeight) >=
    document.documentElement.scrollHeight - 2
  ) {
    active.value = 'about'
    return
  }
  const line = Math.min(120, innerHeight * 0.23)
  active.value =
    tracked.findLast(([id]) => {
      const section = document.getElementById(id)
      return section && section.getBoundingClientRect().top <= line
    })?.[1] ?? 'home'
}

function userScrolled(event: Event) {
  if (
    event instanceof KeyboardEvent &&
    (![
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      ' ',
    ].includes(event.key) ||
      event.defaultPrevented ||
      (event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest(
            'button, input, select, textarea, summary, dialog',
          ))))
  )
    return
  if (document.querySelector('dialog[open]')) return
  anchorPinned = false
  scheduleMeasure()
}

function scheduleMeasure() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}

watch(anchorRevision, () => {
  const hash = explicitAnchor.value.slice(1)
  anchorPinned = Boolean(hash)
  if (anchorPinned)
    active.value =
      tracked.find(([id]) => id === hash || `${id}-heading` === hash)?.[1] ??
      'home'
  else scheduleMeasure()
})

onMounted(() => {
  const desktop = matchMedia('(width > 780px)')
  const observer = new ResizeObserver(scheduleMeasure)
  const main = document.querySelector('main')
  if (main) observer.observe(main)
  if (/Mac|iPhone|iPad/.test(navigator.platform)) shortcutHint.value = '⌘ K'
  registerMenu(closeMenu)
  desktop.addEventListener('change', closeMenu)
  document.addEventListener('keydown', escapeMenu)
  document.addEventListener('click', outsideMenu)
  window.addEventListener('scroll', scheduleMeasure, { passive: true })
  window.addEventListener('resize', scheduleMeasure)
  window.addEventListener('wheel', userScrolled, { passive: true })
  window.addEventListener('touchmove', userScrolled, { passive: true })
  window.addEventListener('keydown', userScrolled)
  scheduleMeasure()
  onBeforeUnmount(() => {
    registerMenu(() => {})
    observer.disconnect()
    desktop.removeEventListener('change', closeMenu)
    document.removeEventListener('keydown', escapeMenu)
    document.removeEventListener('click', outsideMenu)
    window.removeEventListener('scroll', scheduleMeasure)
    window.removeEventListener('resize', scheduleMeasure)
    window.removeEventListener('wheel', userScrolled)
    window.removeEventListener('touchmove', userScrolled)
    window.removeEventListener('keydown', userScrolled)
    cancelAnimationFrame(frame)
  })
})
</script>

<template>
  <header class="site-header">
    <div class="portfolio-container header-layout">
      <a class="brand" href="/" aria-label="Home" @click="followLink">
        <svg
          aria-hidden="true"
          width="54"
          height="32"
          viewBox="0 0 58 34"
          fill="currentColor"
        >
          <path
            d="M1 30 14 4h6l12 26h-7l-8.3-18.7L8 30zm11-2 2.7-5.8h5L22 28zm13-24h13C51 4 52 18 42 21l8 9h-8l-10-12v-2h6a3.3 3.3 0 1 0 0-6H28Z"
          />
          <circle cx="54.5" cy="27.3" r="3.1" fill="#528cff" />
        </svg>
      </a>

      <details ref="disclosure" class="menu-disclosure">
        <summary
          ref="summary"
          class="portfolio-icon-control header-control"
          aria-label="Menu"
          aria-controls="primary-navigation"
        >
          <UIcon class="menu-open-icon" name="lucide:menu" aria-hidden="true" />
          <UIcon class="menu-close-icon" name="lucide:x" aria-hidden="true" />
        </summary>
      </details>

      <nav
        id="primary-navigation"
        ref="navigation"
        class="primary-nav"
        aria-label="Primary"
      >
        <ul>
          <li v-for="{ id, path, label } in sections" :key="id">
            <a
              v-if="isHome"
              :href="`#${id}`"
              :aria-current="current(id)"
              @click="followLink"
            >
              {{ label }}
            </a>
            <a
              v-else
              :href="path"
              :aria-current="current(id)"
              @click="followLink"
            >
              {{ label }}
            </a>
          </li>
        </ul>
      </nav>

      <div v-if="ready" class="header-tools">
        <button
          id="quick-access-trigger"
          class="portfolio-icon-control header-control quick-access-control"
          type="button"
          aria-label="Quick access"
          :aria-keyshortcuts="shortcutHint === '⌘ K' ? 'Meta+K' : 'Control+K'"
          aria-haspopup="dialog"
          @click="
            show({ kind: 'palette' }, $event.currentTarget as HTMLElement)
          "
        >
          <UIcon name="lucide:search" aria-hidden="true" />
          <kbd aria-hidden="true">{{ shortcutHint }}</kbd>
        </button>
        <button
          class="portfolio-icon-control header-control"
          type="button"
          aria-label="Open terminal"
          aria-haspopup="dialog"
          @click="
            show({ kind: 'terminal' }, $event.currentTarget as HTMLElement)
          "
        >
          <UIcon name="lucide:terminal" aria-hidden="true" />
        </button>
        <button
          class="portfolio-icon-control header-control"
          type="button"
          :aria-label="
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          "
          @click="toggleTheme"
        >
          <UIcon v-if="theme === 'dark'" name="lucide:sun" aria-hidden="true" />
          <UIcon v-else name="lucide:moon" aria-hidden="true" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  container-type: inline-size;
  position: relative;
  z-index: 2;
  border-block-end: 1px solid var(--portfolio-divider);
}

.header-layout {
  display: grid;
  min-height: calc(var(--portfolio-header-height) - 1px);
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
}

.brand {
  display: inline-flex;
  min-height: var(--portfolio-target-size);
  align-items: center;
  justify-self: start;
  color: var(--portfolio-text);
}

.primary-nav ul {
  display: flex;
  gap: clamp(0.65rem, 2.35vw, 2rem);
}

.primary-nav a {
  position: relative;
  display: flex;
  min-height: var(--portfolio-target-size);
  align-items: center;
  color: var(--portfolio-muted);
  font-size: 0.875rem;
  font-weight: 525;
}

.primary-nav a:hover,
.primary-nav a[aria-current] {
  color: var(--portfolio-text);
}

.primary-nav a[aria-current]::after {
  position: absolute;
  inset: auto 0 0.25rem;
  border-block-end: 1px solid var(--portfolio-accent);
  content: '';
}

.header-control {
  border: 1px solid var(--portfolio-outline);
  border-radius: var(--portfolio-button-radius);
  background: var(--portfolio-secondary);
}

.header-tools {
  display: flex;
  justify-self: end;
  gap: 0.375rem;
}
.header-control {
  cursor: pointer;
}
.quick-access-control kbd {
  font: 0.75rem var(--font-mono);
  white-space: nowrap;
}
@container (width > 1150px) {
  .quick-access-control {
    padding-inline: 0.65rem;
  }
}
@container (width <= 1150px) {
  .quick-access-control kbd {
    display: none;
  }
}
@container (780px < width <= 900px) {
  .primary-nav ul {
    gap: 1rem;
  }
}

.menu-disclosure,
.menu-close-icon {
  display: none;
}

@container (width <= 780px) {
  .header-layout {
    grid-template-columns: 1fr auto auto;
    grid-template-rows: calc(var(--portfolio-header-height) - 1px) auto;
    column-gap: 0.375rem;
  }

  .brand svg {
    width: 2.8125rem;
  }

  .menu-disclosure {
    display: block;
  }

  .menu-disclosure summary {
    list-style: none;
    cursor: pointer;
  }

  .menu-disclosure summary::-webkit-details-marker {
    display: none;
  }

  .menu-disclosure[open] .menu-open-icon {
    display: none;
  }

  .menu-disclosure[open] .menu-close-icon {
    display: inline-block;
  }

  .primary-nav {
    display: none;
    grid-area: 2 / 1 / 3 / -1;
    padding-block: 0.25rem 0.5rem;
    border-block-start: 1px solid var(--portfolio-divider);
  }

  .header-tools {
    grid-area: 1 / 3;
  }

  .menu-disclosure[open] + .primary-nav {
    display: block;
  }

  .primary-nav ul {
    display: grid;
    gap: 0;
  }

  .primary-nav a[aria-current]::after {
    width: 1.5rem;
  }
}
</style>
