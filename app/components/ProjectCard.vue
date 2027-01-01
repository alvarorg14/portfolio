<script setup lang="ts">
import type { HomepageProject } from '#shared/content/schema'

defineProps<{ project: HomepageProject }>()
</script>

<template>
  <a
    class="portfolio-card project-card"
    :href="project.source.url"
    :aria-labelledby="`project-${project.slug}`"
  >
    <img
      :src="`/images/projects/${project.illustrationKey}.svg`"
      alt=""
      width="400"
      height="180"
      loading="lazy"
    />
    <div class="project-details">
      <h3 :id="`project-${project.slug}`">
        {{ project.title }}
        <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
      </h3>
      <p>{{ project.summary }}</p>
      <ul class="portfolio-meta project-tags" aria-label="Technologies">
        <li v-for="technology in project.technologies" :key="technology">
          {{ technology }}
        </li>
      </ul>
    </div>
  </a>
</template>

<style scoped>
.project-card {
  display: flex;
  height: 100%;
  flex-direction: column;
  transition:
    transform var(--portfolio-duration) ease,
    border-color var(--portfolio-duration) ease;
}

.project-card:is(:hover, :focus-visible) {
  transform: translateY(calc(-1 * var(--portfolio-card-lift)));
  border-color: var(--portfolio-accent);
}

.project-card img {
  width: 100%;
  height: auto;
  border-radius: calc(var(--portfolio-card-radius) - 1px)
    calc(var(--portfolio-card-radius) - 1px) 0 0;
}

.project-details {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: clamp(0.85rem, 1.5vw, 1.25rem);
}

.project-details h3 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 1.0625rem;
  font-weight: 650;
  line-height: 1.35;
}

.project-details h3 .iconify {
  flex: none;
  color: var(--portfolio-accent);
}

.project-details p {
  margin-block: 0.5rem 1rem;
  color: var(--portfolio-muted);
  font-size: 0.9375rem;
  line-height: 1.55;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-block-start: auto;
  font-size: 0.75rem;
}

.project-tags li {
  padding: 0.125rem 0.5rem;
  border: 1px solid var(--portfolio-divider);
  border-radius: 0.35rem;
  background: var(--portfolio-secondary);
}
</style>
