<script setup lang="ts">
import type { Contribution } from '#shared/content/schema'
import { contributionAction } from '#shared/content/views'

defineProps<{ contributions: Contribution[] }>()
</script>

<template>
  <section
    id="open-source"
    class="portfolio-section"
    aria-labelledby="open-source-heading"
    tabindex="-1"
  >
    <div class="portfolio-container contribution-layout">
      <h2 id="open-source-heading" class="portfolio-heading">
        Open source<span v-if="contributions.length === 1">
          · {{ contributions[0]?.title }}</span
        >
      </h2>
      <ul class="contributions">
        <li v-for="contribution in contributions" :key="contribution.id">
          <div class="contribution">
            <UIcon
              name="lucide:git-merge"
              class="contribution-icon"
              aria-hidden="true"
            />
            <div>
              <h3 v-if="contributions.length > 1">{{ contribution.title }}</h3>
              <p>{{ contribution.summary }}</p>
              <a
                class="portfolio-text-link"
                :href="contribution.pullRequestUrl"
              >
                {{ contributionAction(contribution.pullRequestUrl) }}
                <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
              </a>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.contribution-layout {
  display: grid;
  grid-template-columns: minmax(0, 33fr) minmax(0, 64fr);
  gap: 1rem 3%;
}

.contribution-layout h2 {
  font-size: clamp(1.375rem, 2.2vw, 1.75rem);
}

.contributions {
  display: grid;
  gap: 1rem;
}

.contribution {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  color: var(--portfolio-muted);
}

.contribution-icon {
  flex: none;
  margin-block-start: 0.25em;
  color: var(--portfolio-accent);
}

@media (max-width: 780px) {
  .contribution-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
