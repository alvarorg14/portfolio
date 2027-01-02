<script setup lang="ts">
defineProps<{ badgePath?: string; code: string }>()
</script>

<template>
  <span class="certification-mark" aria-hidden="true">
    <img
      v-if="badgePath"
      :src="badgePath"
      alt=""
      width="144"
      height="144"
      decoding="async"
    />
    <span v-else class="portfolio-meta">{{ code }}</span>
  </span>
</template>

<style scoped>
.certification-mark {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  width: var(--certification-mark-size, 6.25rem);
  border-radius: var(--portfolio-card-radius);
  background: var(--portfolio-secondary);
  border: 1px solid var(--portfolio-divider);
  padding: calc(var(--certification-mark-size, 6.25rem) * 0.08);
}

.certification-mark img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
