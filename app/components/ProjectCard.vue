<script setup lang="ts">
import type { ProjectCard } from '#shared/content/views'

withDefaults(
  defineProps<{
    project: ProjectCard
    heading: 'h2' | 'h3'
    preview?: boolean
  }>(),
  { preview: false },
)
const emit = defineEmits<{ preview: [MouseEvent] }>()
</script>

<template>
  <NuxtLink
    v-slot="{ href, navigate }"
    custom
    :to="project.path"
    :prefetch="false"
  >
    <a
      :href="href ?? project.path"
      class="portfolio-card project-card"
      :aria-labelledby="`project-${project.slug}`"
      :aria-haspopup="preview ? 'dialog' : undefined"
      @click="preview ? emit('preview', $event) : navigate($event)"
    >
      <img
        :src="`/images/projects/${project.illustrationKey}.svg`"
        alt=""
        width="400"
        height="180"
        loading="lazy"
      />
      <div class="project-details">
        <component
          :is="heading"
          :id="`project-${project.slug}`"
          class="project-title"
        >
          {{ project.title }}
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </component>
        <p>{{ project.summary }}</p>
        <ul class="portfolio-meta portfolio-tags" aria-label="Technologies">
          <li v-for="technology in project.technologies" :key="technology">
            {{ technology }}
          </li>
        </ul>
      </div>
    </a>
  </NuxtLink>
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

.project-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 1.0625rem;
  font-weight: 650;
  line-height: 1.35;
}

.project-title .iconify {
  flex: none;
  color: var(--portfolio-accent);
}

.project-details p {
  margin-block: 0.5rem 1rem;
  color: var(--portfolio-muted);
  font-size: 0.9375rem;
  line-height: 1.55;
}

.portfolio-tags {
  margin-block-start: auto;
}
</style>
