<script setup lang="ts">
type Neighbor = { path: string; title: string; employer?: string }
const { neighbors } = defineProps<{
  kind: 'role' | 'degree'
  neighbors: { newer?: Neighbor; older?: Neighbor }
}>()
const directions = [
  ['Newer', neighbors.newer],
  ['Older', neighbors.older],
] as const
</script>

<template>
  <nav
    v-if="neighbors.newer || neighbors.older"
    class="background-neighbors"
    :aria-label="`Adjacent ${kind}s`"
  >
    <template v-for="[direction, entry] in directions" :key="direction">
      <PortfolioDestination
        v-if="entry"
        :href="entry.path"
        class="portfolio-text-link"
      >
        <span>
          <span class="portfolio-meta">{{ direction }} {{ kind }}</span>
          {{ entry.title
          }}<template v-if="entry.employer"> · {{ entry.employer }}</template>
        </span>
        <UIcon
          :name="
            direction === 'Newer' ? 'lucide:arrow-up' : 'lucide:arrow-down'
          "
          aria-hidden="true"
        />
      </PortfolioDestination>
    </template>
  </nav>
</template>

<style scoped>
.background-neighbors {
  display: grid;
  gap: 0.25rem 1.25rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  margin-block-start: 1.5rem;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.background-neighbors .portfolio-meta {
  display: block;
  margin-block-end: 0.2rem;
}
</style>
