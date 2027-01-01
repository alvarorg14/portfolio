<script setup lang="ts">
import type { HomepageProject } from '#shared/content/schema'

defineProps<{ projects: HomepageProject[]; repositoriesUrl: string }>()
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
          Featured projects
        </h2>
        <a class="portfolio-text-link" :href="repositoriesUrl">
          <UIcon name="lucide:grid-2x2" aria-hidden="true" />
          All projects on GitHub
        </a>
      </div>
      <ul class="projects-grid">
        <li v-for="project in projects" :key="project.slug">
          <ProjectCard :project="project" />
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

.projects-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--portfolio-card-gap);
}

@media (max-width: 780px) {
  #projects {
    padding-block-start: 1.875rem;
  }

  .projects-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .projects-heading {
    margin-block-end: 0.65rem;
  }
}
</style>
