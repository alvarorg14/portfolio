<script setup lang="ts">
import DialogDestination from './DialogDestination.vue'
import previews from '#build/project-previews'
import type { Overlay } from '~/composables/usePortfolioInteractions'

const { selection } = defineProps<{ selection: Overlay }>()
const project = computed(() =>
  selection.kind === 'project'
    ? previews.find(({ slug }) => slug === selection.slug)
    : undefined,
)
</script>

<template>
  <div v-if="project">
    <img
      :src="`/images/projects/${project.illustrationKey}.svg`"
      alt=""
      width="400"
      height="180"
      class="portfolio-card mb-4 h-auto w-full"
    />
    <p class="dialog-prose">{{ project.summary }}</p>
    <ul class="portfolio-meta portfolio-tags" aria-label="Technologies">
      <li v-for="technology in project.technologies" :key="technology">
        {{ technology }}
      </li>
    </ul>
    <div class="dialog-actions mt-2">
      <DialogDestination :href="project.path" class="portfolio-text-link"
        >Read case study</DialogDestination
      >
      <a :href="project.source.url" class="portfolio-text-link">
        {{
          project.source.kind === 'org'
            ? 'View thesis organization on GitHub'
            : 'View on GitHub'
        }}
        <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
      </a>
    </div>
  </div>
</template>
