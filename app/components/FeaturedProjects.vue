<script setup lang="ts">
import type { ProjectCard } from '#shared/content/views'

defineProps<{ projects: ProjectCard[] }>()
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
        <NuxtLink class="portfolio-text-link" to="/projects/">
          <UIcon name="lucide:grid-2x2" aria-hidden="true" />
          All projects
        </NuxtLink>
      </div>
      <ul class="portfolio-project-grid featured-grid">
        <li v-for="project in projects" :key="project.slug">
          <ProjectCard :project="project" heading="h3" />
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
