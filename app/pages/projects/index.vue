<script setup lang="ts">
import catalog from '#build/catalog'
import identity from '#build/identity'
import {
  catalogFilters,
  catalogQuery,
  filterProjects,
  technologyOptions,
} from '#shared/content/catalog'

const { cards, repositoriesUrl } = catalog
const route = useRoute()
const router = useRouter()
const controlsReady = ref(false)
const options = technologyOptions(cards)
const validOptions = new Set(options.map(({ value }) => value))
const filters = computed(() =>
  controlsReady.value
    ? catalogFilters(route.query, validOptions)
    : { q: '', tech: '' },
)
const results = computed(() => filterProjects(cards, filters.value))
const searchDraft = ref('')
const search = useTemplateRef('search')
const catalogReturn = useState<ReturnType<typeof catalogQuery>>(
  'catalog-return',
  () => ({}),
)

useSeoMeta({
  title: `Projects — ${identity.displayName}`,
  description: `Engineering projects by ${identity.displayName} covering Kubernetes, GitOps, observability and software development.`,
})
useHead({
  link: [
    { rel: 'canonical', href: new URL('/projects/', identity.siteUrl).href },
  ],
})

function syncQuery() {
  const query = catalogQuery(filters.value)
  catalogReturn.value = query
  const destination = { path: '/projects/', query, hash: route.hash }
  if (router.resolve(destination).fullPath !== route.fullPath) {
    void router.replace(destination)
  }
}

function updateSearch(event: Event) {
  searchDraft.value = (event.target as HTMLInputElement).value
  const q = searchDraft.value.trim()
  if (q !== filters.value.q) {
    const query = catalogQuery({ ...filters.value, q })
    void router.replace({ path: '/projects/', query, hash: route.hash })
  }
}

function updateTechnology(event: Event) {
  const tech = (event.target as HTMLSelectElement).value
  const query = catalogQuery({ q: searchDraft.value.trim(), tech })
  void router.push({ path: '/projects/', query })
}

function reset() {
  searchDraft.value = ''
  void router.push('/projects/')
  search.value?.focus()
}

onMounted(() => {
  controlsReady.value = true
  searchDraft.value = filters.value.q
  syncQuery()
})

watch(
  () => route.fullPath,
  () => {
    if (!controlsReady.value || route.path !== '/projects/') return
    if (searchDraft.value.trim() !== filters.value.q)
      searchDraft.value = filters.value.q
    syncQuery()
  },
)
</script>

<template>
  <div class="portfolio-container portfolio-page">
    <h1 class="portfolio-display">Projects</h1>
    <p class="portfolio-page-intro">
      I build tools for operating Kubernetes, shipping software and making
      day-to-day engineering work easier. Explore the decisions behind each
      project and follow the public source.
    </p>
    <a class="portfolio-text-link" :href="repositoriesUrl">
      Browse repositories on GitHub
      <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
    </a>

    <form
      v-if="controlsReady"
      class="catalog-controls"
      role="search"
      aria-label="Project catalog"
      @submit.prevent
    >
      <label>
        Search projects
        <input
          ref="search"
          type="search"
          :value="searchDraft"
          @input="updateSearch"
        />
      </label>
      <label>
        Technology
        <select :value="filters.tech" @change="updateTechnology">
          <option value="">All technologies</option>
          <option
            v-for="{ value, label } in options"
            :key="value"
            :value="value"
          >
            {{ label }}
          </option>
        </select>
      </label>
      <button
        class="catalog-reset portfolio-button portfolio-button--secondary"
        type="button"
        @click="reset"
      >
        Clear filters
      </button>
    </form>

    <p v-if="controlsReady" role="status" class="portfolio-meta result-count">
      {{ results.length }} {{ results.length === 1 ? 'project' : 'projects' }}
    </p>
    <ul
      v-if="results.length"
      class="portfolio-project-grid catalog-grid"
      aria-label="Project results"
    >
      <li v-for="project in results" :key="project.slug">
        <ProjectCard :project="project" heading="h2" />
      </li>
    </ul>
    <div v-else class="portfolio-card catalog-empty">
      <h2 class="portfolio-heading">No matching projects</h2>
      <p>Try a different search or show the complete catalog.</p>
      <button class="portfolio-text-link" type="button" @click="reset">
        Show all projects
      </button>
    </div>
  </div>
</template>

<style scoped>
.catalog-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(10rem, 0.5fr) auto;
  align-items: end;
  gap: 0.85rem;
  margin-block-start: 1.65rem;
  padding-block-start: 1.25rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.catalog-controls label {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 575;
}

.catalog-controls :is(input, select) {
  min-height: var(--portfolio-button-height);
  min-width: 0;
  width: 100%;
  border: 1px solid var(--portfolio-field-outline);
  border-radius: var(--portfolio-button-radius);
  padding-inline: 0.8rem;
  background: var(--portfolio-secondary);
  font-size: 1rem;
  font-weight: 400;
  color: var(--portfolio-text);
}

.catalog-controls select {
  appearance: auto;
}

.catalog-reset {
  border-color: var(--portfolio-field-outline);
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 575;
}

.result-count {
  margin-block: 0.9rem;
}

.catalog-grid {
  margin-block-start: 1rem;
}

.catalog-empty {
  padding: clamp(1.25rem, 4vw, 2.5rem);
}

.catalog-empty p {
  margin-block-start: 0.75rem;
  color: var(--portfolio-muted);
}

.catalog-empty button {
  cursor: pointer;
}

@media (max-width: 1000px) {
  .catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 630px) {
  .catalog-controls,
  .catalog-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .catalog-reset {
    justify-self: start;
  }
}
</style>
