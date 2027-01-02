<script setup lang="ts">
import loaders from '#build/degree-loaders'
import { educationCatalogPath, degreePath } from '#shared/content/paths'
import type { DegreeDetail } from '#shared/content/background'

definePageMeta({ key: (route) => route.path })

const degree = await useBackgroundDetail<DegreeDetail>(loaders, degreePath)
</script>

<template>
  <BackgroundDetail
    :title="degree.title"
    :affiliation="degree.issuer"
    :start="degree.start"
    :end="degree.end"
    :overview="degree.overview"
    :back="{ path: educationCatalogPath, label: 'All education' }"
  >
    <section>
      <h2 class="portfolio-heading">Areas I explored</h2>
      <ul class="background-list">
        <li v-for="area in degree.focusAreas" :key="area">{{ area }}</li>
      </ul>
    </section>
    <section>
      <h2 class="portfolio-heading">{{ degree.capstone.heading }}</h2>
      <p v-for="paragraph in degree.capstone.paragraphs" :key="paragraph">
        {{ paragraph }}
      </p>
      <PortfolioDestination
        v-for="project in degree.relatedProjects"
        :key="project.slug"
        :href="project.path"
        class="portfolio-text-link"
      >
        Explore the {{ project.title }}
        <UIcon name="lucide:arrow-right" aria-hidden="true" />
      </PortfolioDestination>
    </section>
    <section>
      <h2 class="portfolio-heading">What I learned</h2>
      <p>{{ degree.takeaway }}</p>
    </section>
    <BackgroundNeighbors kind="degree" :neighbors="degree.neighbors" />
  </BackgroundDetail>
</template>
