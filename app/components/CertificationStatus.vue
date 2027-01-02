<script setup lang="ts">
import {
  credentialValidity,
  displayCalendarDate,
  validityLabels,
  type JourneyAward,
} from '#shared/content/certifications'
import { displayDate } from '#shared/content/editorial-date'

const props = defineProps<{
  award: JourneyAward
  asOf: string
  detailed?: boolean
}>()
const validity = computed(() => credentialValidity(props.award, props.asOf))
</script>

<template>
  <p class="portfolio-meta certification-status">
    <template v-if="validity === 'unearned'"
      >Award date has not arrived</template
    >
    <template v-else>
      Earned ·
      <time :datetime="award.issued">{{ displayDate(award.issued) }}</time>
      <template v-if="validity !== 'unknown' || detailed">
        · {{ validityLabels[validity] }}</template
      >
    </template>
  </p>
  <p
    v-if="
      detailed &&
      validity !== 'unearned' &&
      (award.validFrom || award.validThrough)
    "
    class="portfolio-meta certification-dates"
  >
    <template v-if="award.validFrom">
      Valid from
      <time :datetime="award.validFrom">{{
        displayCalendarDate(award.validFrom)
      }}</time>
    </template>
    <template v-if="award.validThrough">
      {{ award.validFrom ? ' through ' : 'Valid through '
      }}<time :datetime="award.validThrough">{{
        displayCalendarDate(award.validThrough)
      }}</time>
    </template>
  </p>
</template>

<style scoped>
.certification-status {
  color: var(--portfolio-accent);
}

.certification-dates {
  margin-block-start: 0.25rem;
}
</style>
