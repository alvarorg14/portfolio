<script setup lang="ts">
import DialogDestination from './DialogDestination.vue'
import layers from '#build/layers'
import { contributionAction, type Layer } from '#shared/content/views'
import type { Overlay } from '~/composables/usePortfolioInteractions'

const { selection } = defineProps<{ selection: Overlay }>()
const layer = computed<Layer | undefined>(() =>
  selection.kind === 'layer'
    ? layers.find(({ marker }) => marker === selection.marker)
    : undefined,
)
</script>

<template>
  <div v-if="layer">
    <p class="dialog-prose">{{ layer.narrative }}</p>
    <ul class="portfolio-meta portfolio-tags" aria-label="Technologies">
      <li v-for="technology in layer.technologies" :key="technology">
        {{ technology }}
      </li>
    </ul>
    <p v-if="layer.contribution" class="dialog-prose mt-4 mb-0">
      {{ layer.contribution.summary }}
    </p>
    <div class="dialog-actions mt-2">
      <DialogDestination :href="layer.href" class="portfolio-text-link">{{
        layer.action
      }}</DialogDestination>
      <a
        v-if="layer.contribution"
        :href="layer.contribution.pullRequestUrl"
        class="portfolio-text-link"
      >
        {{ contributionAction(layer.contribution.pullRequestUrl) }}
        <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
      </a>
    </div>
  </div>
</template>
