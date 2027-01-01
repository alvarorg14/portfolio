<script setup lang="ts">
import type { ProjectDetail } from '#shared/content/views'

defineProps<{ facts: NonNullable<ProjectDetail['github']> }>()
const date = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})
</script>

<template>
  <ul
    class="portfolio-meta repository-facts"
    aria-label="GitHub repository facts"
  >
    <li v-if="facts.archived">Archived on GitHub</li>
    <li data-snapshot-value>
      {{ facts.stars }} {{ facts.stars === 1 ? 'star' : 'stars' }}
    </li>
    <li v-if="facts.latestRelease">
      <a :href="facts.latestRelease.url" data-snapshot-value
        >Release {{ facts.latestRelease.tag }}</a
      >
      <time :datetime="facts.latestRelease.publishedAt" data-snapshot-value>{{
        date.format(new Date(facts.latestRelease.publishedAt))
      }}</time>
    </li>
    <li>
      GitHub snapshot ·
      <time :datetime="facts.snapshotAt" data-snapshot-value>{{
        date.format(new Date(facts.snapshotAt))
      }}</time>
    </li>
  </ul>
</template>

<style scoped>
.repository-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.9rem;
  margin-block-start: 0.45rem;
  color: var(--portfolio-muted);
  overflow-wrap: anywhere;
}

.repository-facts a {
  color: var(--portfolio-accent);
  text-decoration: underline;
}

.repository-facts a + time {
  margin-inline-start: 0.4em;
}
</style>
