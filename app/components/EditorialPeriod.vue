<script setup lang="ts">
const props = defineProps<{ start: string; end?: string | null }>()

const formatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function displayDate(date: string) {
  return date.length === 4
    ? date
    : formatter.format(new Date(`${date}-01T00:00:00Z`))
}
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
