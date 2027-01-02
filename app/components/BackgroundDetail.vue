<script setup lang="ts">
defineProps<{
  title: string
  affiliation: string
  start: string
  end: string | null
  overview: string
  back: { path: string; label: string }
}>()
</script>

<template>
  <article class="portfolio-container portfolio-page">
    <PortfolioDestination :href="back.path" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      {{ back.label }}
    </PortfolioDestination>
    <div class="background-detail">
      <header class="background-detail-intro">
        <h1 class="portfolio-display">{{ title }}</h1>
        <p class="background-affiliation">{{ affiliation }}</p>
        <EditorialPeriod :start="start" :end="end" />
        <p class="portfolio-page-intro">{{ overview }}</p>
        <slot name="intro" />
      </header>
      <slot />
    </div>
  </article>
</template>

<style>
.background-detail {
  max-width: var(--portfolio-reading-width);
  margin-inline: auto;
}

.background-detail-intro {
  margin-block: 0.75rem 1.85rem;
  padding-block-end: 1.45rem;
  border-block-end: 1px solid var(--portfolio-divider);
}

.background-detail .portfolio-display {
  font-size: clamp(2rem, 5vw, 3.65rem);
  overflow-wrap: anywhere;
}

.background-affiliation {
  margin-block: 0.65rem 0.35rem;
  font-weight: 575;
}

.background-detail section + section {
  margin-block-start: 1.65rem;
}

.background-detail section p,
.background-detail .background-list {
  color: var(--portfolio-muted);
  margin-block-start: 0.55rem;
}

.background-detail .portfolio-tags {
  margin-block-start: 0.9rem;
}

.background-list {
  display: grid;
  gap: 0.35rem;
  padding-inline-start: 1.25rem;
  list-style: disc;
}

.background-related {
  padding: clamp(0.85rem, 3vw, 1.4rem);
}
</style>
