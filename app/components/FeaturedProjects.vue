<script setup lang="ts">
import type { ProjectCard } from '#shared/content/views'

import { primaryActivation } from '#shared/content/interactions'

const { projects } = defineProps<{ projects: ProjectCard[] }>()
const { ready, show } = usePortfolioInteractions()
const expanded = ref(false)
const rest = shallowRef<ProjectCard[]>([])
const toggle = useTemplateRef('toggle')
const busy = ref(false)
const status = ref('')

async function changeGrid() {
  if (busy.value) return
  if (expanded.value) {
    toggle.value?.focus({ preventScroll: true })
    expanded.value = false
    status.value = `${projects.length} featured projects shown`
    return
  }
  busy.value = true
  try {
    if (!rest.value.length) {
      const { default: catalog } = await import('#build/catalog')
      rest.value = catalog.cards.filter(
        ({ featuredRank }) => featuredRank === undefined,
      )
    }
    expanded.value = true
    status.value = `${projects.length + rest.value.length} projects shown`
  } catch {
    status.value =
      'The remaining cards could not load. Open the project catalog to see all projects.'
  } finally {
    busy.value = false
  }
}

function openPreview(event: MouseEvent, project: ProjectCard) {
  if (!ready.value || !primaryActivation(event)) return
  event.preventDefault()
  show(
    {
      kind: 'project',
      slug: project.slug,
      title: project.title,
      path: project.path,
    },
    event.currentTarget as HTMLElement,
  )
}
</script>

<template>
  <section
    id="projects"
    class="portfolio-section"
    aria-labelledby="projects-heading"
    tabindex="-1"
  >
    <div class="portfolio-container">
      <div class="projects-heading">
        <h2 id="projects-heading" class="portfolio-heading">
          {{ expanded ? 'All projects' : 'Featured projects' }}
        </h2>
        <div class="dialog-actions">
          <button
            v-if="ready"
            ref="toggle"
            type="button"
            class="portfolio-text-link"
            :aria-expanded="expanded"
            aria-controls="featured-grid"
            @click="changeGrid"
          >
            <UIcon name="lucide:grid-2x2" aria-hidden="true" />
            {{ expanded ? 'Featured only' : 'All projects' }}
          </button>
          <a v-else class="portfolio-text-link" href="/projects/">
            <UIcon name="lucide:grid-2x2" aria-hidden="true" />
            All projects
          </a>
          <NuxtLink
            v-if="expanded || status.startsWith('The remaining')"
            class="portfolio-text-link"
            to="/projects/"
            no-prefetch
          >
            Open project catalog
          </NuxtLink>
        </div>
      </div>
      <p
        v-if="ready"
        role="status"
        :class="{ 'sr-only': !status.startsWith('The remaining') }"
      >
        {{ status }}
      </p>
      <ul id="featured-grid" class="portfolio-project-grid featured-grid">
        <li
          v-for="project in expanded ? [...projects, ...rest] : projects"
          :key="project.slug"
        >
          <ProjectCard
            :project="project"
            heading="h3"
            :preview="ready"
            @preview="openPreview($event, project)"
          />
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
#projects {
  padding-block-start: 3.25rem;
}

.projects-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  margin-block-end: 0.75rem;
}

@media (max-width: 780px) {
  #projects {
    padding-block-start: 1.875rem;
  }

  .featured-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .projects-heading {
    margin-block-end: 0.65rem;
  }
}
</style>
