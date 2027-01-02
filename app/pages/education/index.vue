<script setup lang="ts">
import education from '#build/education-catalog'
import { certificationCatalogPath } from '#shared/content/paths'
</script>

<template>
  <div class="portfolio-container portfolio-page">
    <PortfolioDestination href="/#education" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      Back to homepage
    </PortfolioDestination>
    <h1 class="portfolio-display background-index-title">Education</h1>
    <p class="portfolio-page-intro">{{ education.intro }}</p>

    <ol class="degree-index" role="list">
      <li v-for="degree in education.degrees" :key="degree.id">
        <EditorialPeriod :start="degree.start" :end="degree.end" />
        <h2 class="background-index-entry">
          <PortfolioDestination :href="degree.path" class="portfolio-text-link">
            {{ degree.title }}
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </PortfolioDestination>
        </h2>
        <p>{{ degree.issuer }}</p>
        <p class="degree-summary">{{ degree.summary }}</p>
      </li>
    </ol>
    <PortfolioDestination
      :href="certificationCatalogPath"
      class="portfolio-text-link"
    >
      View certifications
      <UIcon name="lucide:arrow-right" aria-hidden="true" />
    </PortfolioDestination>
  </div>
</template>

<style scoped>
.degree-index {
  max-width: var(--portfolio-reading-width);
  margin-block: 1.65rem 1rem;
}

.degree-index > li {
  border-block-start: 1px solid var(--portfolio-divider);
  padding-block: 0.95rem 1rem;
}

.degree-summary {
  margin-block-start: 0.25rem;
  color: var(--portfolio-muted);
}
</style>
