<script setup lang="ts">
import journey from '#build/certification-journey'
import {
  dayBefore,
  displayCalendarDate,
  selectJourney,
} from '#shared/content/certifications'

const props = defineProps<{ asOf: string }>()
const progress = computed(() =>
  selectJourney(journey.awards, journey, props.asOf),
)
const expired = computed(() =>
  progress.value.required.some(({ validity }) => validity === 'expired'),
)
const complete = computed(
  () => progress.value.earned === progress.value.required.length,
)
const allActive = computed(
  () => progress.value.confirmedActive === progress.value.required.length,
)
const codes = new Map(journey.milestones.map(({ id, code }) => [id, code]))
</script>

<template>
  <section
    id="kubestronaut"
    class="journey"
    aria-labelledby="kubestronaut-heading"
    tabindex="-1"
  >
    <h2 id="kubestronaut-heading" class="portfolio-heading">
      {{ journey.title }}
    </h2>
    <p class="journey-intro">
      I’m working toward Kubestronaut, CNCF’s recognition for holding all the
      required Kubernetes certifications at the same time.
    </p>

    <div class="journey-progress" aria-live="polite">
      <p class="journey-count">
        <strong>{{ progress.earned }} of {{ progress.required.length }}</strong>
        required certifications earned
      </p>
      <p v-if="progress.focus" class="portfolio-meta">
        Currently studying {{ progress.focus.code }}
      </p>
      <p v-if="allActive">All required certifications active.</p>
      <p v-else-if="expired">
        Renew expired credentials to keep the required certifications active
        together.
      </p>
      <p
        v-if="
          complete &&
          !allActive &&
          progress.required.some(
            ({ validity }) => validity === 'unknown' || validity === 'pending',
          )
        "
      >
        Confirm current validity for the remaining credentials.
      </p>
      <p class="portfolio-meta">
        Progress as of
        <time :datetime="asOf">{{ displayCalendarDate(asOf) }}</time> (UTC)
      </p>
    </div>

    <ol
      class="journey-track"
      :class="{ 'journey-track--six': progress.required.length >= 6 }"
      aria-label="Required certifications"
      role="list"
    >
      <li v-for="node in progress.required" :key="node.id">
        <JourneyMilestone :milestone="node" />
      </li>
    </ol>

    <div
      v-if="progress.upcoming.length && progress.upcomingDate"
      class="journey-upcoming"
    >
      <p class="portfolio-meta">
        {{
          progress.upcoming.length === 1
            ? 'Upcoming requirement'
            : 'Upcoming requirements'
        }}
        ·
        <time :datetime="progress.upcomingDate">{{
          displayCalendarDate(progress.upcomingDate)
        }}</time>
      </p>
      <JourneyMilestone
        v-for="node in progress.upcoming"
        :key="node.id"
        :milestone="node"
        upcoming
      />
    </div>

    <p class="journey-note">
      CNCF requires all applicable certifications to be active at the same time.
      CNCF confers the recognition.
    </p>
    <details class="journey-policy">
      <summary>Requirement dates</summary>
      <ul>
        <li
          v-for="(rule, index) in journey.requirements"
          :key="rule.effectiveFrom ?? 'default'"
        >
          <template v-if="rule.effectiveFrom"
            >From {{ displayCalendarDate(rule.effectiveFrom) }}</template
          >
          <template v-else-if="journey.requirements[index + 1]?.effectiveFrom">
            Through
            {{
              displayCalendarDate(
                dayBefore(journey.requirements[index + 1]!.effectiveFrom!),
              )
            }}
          </template>
          <template v-else>Current requirements</template>
          · {{ rule.ids.map((id) => codes.get(id)).join(', ') }}
        </li>
      </ul>
    </details>
    <div class="journey-links">
      <a class="portfolio-text-link" :href="journey.programUrl">
        Kubestronaut program
        <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
      </a>
      <a class="portfolio-text-link" :href="journey.requirementsUrl">
        Check CNCF requirements
        <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
      </a>
    </div>
  </section>
</template>

<style scoped>
.journey {
  margin-block-start: var(--portfolio-section-space);
  padding-block-start: clamp(1.5rem, 3.5vw, 2.5rem);
  border-block-start: 1px solid var(--portfolio-divider);
  scroll-margin-block-start: calc(var(--portfolio-header-height) + 1rem);
}

.journey-intro,
.journey-note {
  max-width: var(--portfolio-reading-width);
  margin-block-start: 0.6rem;
  color: var(--portfolio-muted);
}

.journey-progress {
  display: grid;
  gap: 0.25rem;
  margin-block: 1.5rem;
  padding-inline-start: 0.9rem;
  border-inline-start: 2px solid var(--portfolio-accent);
}

.journey-count {
  font-size: 1.05rem;
}

.journey-count strong {
  margin-inline-end: 0.2rem;
  font: 1.35rem var(--font-mono);
  color: var(--portfolio-accent);
}

.journey-track {
  --journey-columns: 5;
  --journey-gap: 1rem;
  display: grid;
  grid-template-columns: repeat(var(--journey-columns), minmax(0, 1fr));
  gap: var(--journey-gap);
  margin-block: 1.6rem 1.2rem;
}

.journey-track--six {
  --journey-columns: 6;
}

.journey-track li {
  position: relative;
  min-width: 0;
}

.journey-track li:not(:last-child)::before {
  content: '';
  position: absolute;
  inset-block-start: calc(var(--portfolio-journey-marker) / 2);
  inset-inline: calc(var(--portfolio-journey-marker) / 2)
    calc(-1 * var(--journey-gap) - var(--portfolio-journey-marker) / 2);
  border-block-start: 1px solid var(--portfolio-field-outline);
}

.journey-upcoming {
  display: grid;
  gap: 0.65rem;
  max-width: 22rem;
  margin-block: 1.15rem;
  padding: 0.75rem 1rem;
  border-inline-start: 1px dashed var(--portfolio-field-outline);
  background: var(--portfolio-secondary);
}

.journey-upcoming :deep(summary) {
  grid-template-columns: var(--portfolio-journey-marker) minmax(0, 1fr) auto;
  column-gap: 0.8rem;
}

.journey-upcoming :deep(.milestone-marker) {
  grid-column: auto;
  margin-block-end: 0;
}

.journey-upcoming :deep(.milestone-detail) {
  margin-inline-start: calc(var(--portfolio-journey-marker) + 0.8rem);
}

.journey-note {
  margin-block-start: 1.3rem;
}

.journey-policy {
  color: var(--portfolio-muted);
  font-size: 0.9rem;
}

.journey-policy summary {
  width: fit-content;
  min-height: var(--portfolio-target-size);
  align-content: center;
  cursor: pointer;
}

.journey-policy ul {
  padding-inline-start: 1.2rem;
  list-style: disc;
}

.journey-links {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.2rem;
}

@media (780px < width <= 900px) {
  .journey-track {
    --journey-gap: 0.5rem;
  }
}

@media (max-width: 780px) {
  .journey-track {
    --journey-gap: 0.7rem;
    grid-template-columns: minmax(0, 1fr);
  }

  .journey-track li:not(:last-child)::before {
    inset-block: calc(var(--portfolio-journey-marker) / 2)
      calc(-1 * var(--journey-gap) - var(--portfolio-journey-marker) / 2);
    inset-inline: calc(var(--portfolio-journey-marker) / 2) auto;
    border-block-start: 0;
    border-inline-start: 1px solid var(--portfolio-field-outline);
  }
}
</style>
