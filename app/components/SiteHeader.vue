<script setup lang="ts">
defineProps<{ theme: 'dark' | 'light' }>()

const emit = defineEmits<{ toggleTheme: [] }>()

const route = useRoute()
const router = useRouter()
const nuxtApp = useNuxtApp()
const isHome = computed(() => route.path === '/')
const sections = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'projects', label: 'Projects', path: '/projects/' },
  { id: 'experience', label: 'Experience', path: '/#experience' },
  { id: 'education', label: 'Education', path: '/#education' },
  { id: 'about', label: 'About', path: '/#about' },
]

const ready = ref(false)
const activeHash = ref('#home')
const disclosure = useTemplateRef('disclosure')
const summary = useTemplateRef('summary')

function syncHash() {
  activeHash.value = window.location.hash || '#home'
}

function current(id: string) {
  if (isHome.value && activeHash.value === `#${id}`) return 'location'
  if (id === 'projects' && /^\/projects(?:\/|$)/.test(route.path)) return 'page'
}
function closeMenu(event: KeyboardEvent) {
  if (event.key === 'Escape' && disclosure.value?.open) {
    event.preventDefault()
    disclosure.value.open = false
    summary.value?.focus()
  }
}

function followLink(event: MouseEvent) {
  if (
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  if (disclosure.value?.open) disclosure.value.open = false
}

const stopNavigation = router.afterEach((to, from, failure) => {
  if (failure) return
  if (
    disclosure.value?.open &&
    (to.path !== from.path || to.hash !== from.hash)
  ) {
    disclosure.value.open = false
  }
  activeHash.value = to.hash || '#home'
  if (import.meta.client && to.path === '/' && from.path !== '/' && to.hash) {
    nuxtApp.hooks.hookOnce('page:loading:end', () => {
      if (router.currentRoute.value.fullPath === to.fullPath) {
        document
          .getElementById(to.hash.slice(1))
          ?.focus({ preventScroll: true })
      }
    })
  }
})

onMounted(() => {
  syncHash()
  ready.value = true
  window.addEventListener('hashchange', syncHash)
})
onUnmounted(() => {
  stopNavigation()
  window.removeEventListener('hashchange', syncHash)
})
</script>

<template>
  <header class="site-header" @keydown="closeMenu">
    <div class="portfolio-container header-layout">
      <NuxtLink class="brand" to="/" aria-label="Home" @click="followLink">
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
      </NuxtLink>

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

      <nav id="primary-navigation" class="primary-nav" aria-label="Primary">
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
            <NuxtLink
              v-else
              :to="path"
              :aria-current="current(id)"
              @click="followLink"
            >
              {{ label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <button
        v-if="ready"
        class="portfolio-icon-control header-control theme-control"
        type="button"
        :aria-label="
          theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
        "
        @click="emit('toggleTheme')"
      >
        <UIcon v-if="theme === 'dark'" name="lucide:sun" aria-hidden="true" />
        <UIcon v-else name="lucide:moon" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.site-header {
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

.theme-control {
  justify-self: end;
}

.menu-disclosure,
.menu-close-icon {
  display: none;
}

@media (max-width: 780px) {
  .header-layout {
    grid-template-columns: 1fr auto auto;
    column-gap: 0.5rem;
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

  .theme-control {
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
