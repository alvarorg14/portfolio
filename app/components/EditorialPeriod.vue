<script setup lang="ts">
import { displayDate } from '#shared/content/editorial-date'

const props = defineProps<{ start: string; end?: string | null }>()
</script>

<template>
  <p class="portfolio-meta editorial-period">
    <time :datetime="props.start">{{ displayDate(props.start) }}</time>
    <template v-if="props.end !== undefined && props.end !== props.start">
      –
      <time v-if="props.end" :datetime="props.end">{{
        displayDate(props.end)
      }}</time>
      <template v-else>Present</template>
    </template>
  </p>
</template>

<style scoped>
.editorial-period {
  color: var(--portfolio-accent);
}
</style>
