<script setup lang="ts">
import type { NuxtError } from '#app'
import { errorContent } from '#shared/content/production'

const props = defineProps<{ error: NuxtError }>()
const retry = useState<string>('route-retry', () => '')
const unavailable = computed(() => props.error.statusCode !== 404)
const title = computed(() =>
  unavailable.value ? 'Page temporarily unavailable' : errorContent.title,
)
const explanation = computed(() =>
  unavailable.value
    ? 'Reload the page to try again, or open the project catalog.'
    : errorContent.description,
)
const route = useRoute()
const retryHref = computed(() =>
  /^\/(?![/\\])/.test(retry.value) ? retry.value : route.fullPath,
)
const dark = computed(
  () =>
    import.meta.server || !document.documentElement.classList.contains('light'),
)
useHead({
  htmlAttrs: { class: () => (dark.value ? 'dark' : 'light') },
  meta: [
    {
      name: 'theme-color',
      content: () => (dark.value ? '#090c12' : '#f8faff'),
    },
  ],
})
useSeoMeta({ title, robots: 'noindex' })
const heading = useTemplateRef('heading')
onMounted(() => heading.value?.focus())
</script>

<template>
  <main class="portfolio-container portfolio-error">
    <img src="/images/monogram.svg" width="54" height="32" alt="" />
    <h1 ref="heading" tabindex="-1" class="portfolio-display">{{ title }}</h1>
    <p class="portfolio-page-intro">{{ explanation }}</p>
    <nav aria-label="Recovery options">
      <a
        v-if="unavailable"
        :href="retryHref"
        class="portfolio-button portfolio-button--primary"
        >Reload page</a
      >
      <a href="/" class="portfolio-button portfolio-button--secondary">Home</a>
      <a href="/projects/" class="portfolio-button portfolio-button--secondary"
        >View projects</a
      >
    </nav>
  </main>
</template>
