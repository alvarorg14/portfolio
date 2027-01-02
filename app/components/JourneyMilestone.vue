<script setup lang="ts">
import {
  validityLabels,
  type JourneyNode,
} from '#shared/content/certifications'

const props = defineProps<{ milestone: JourneyNode; upcoming?: boolean }>()
const labels = {
  earned: 'Earned',
  studying: 'In progress',
  planned: 'Planned',
}
const status = computed(() => {
  if (props.upcoming)
    return props.milestone.state === 'studying'
      ? 'Upcoming requirement · In progress'
      : 'Upcoming requirement'
  if (props.milestone.validity === 'expired') return validityLabels.expired
  return labels[props.milestone.state]
})
const validityNote = computed(() => {
  const validity = props.milestone.validity
  if (!validity || (!props.upcoming && validity === 'expired')) return
  return `${props.upcoming ? 'Earned · ' : ''}${validityLabels[validity]}`
})
const summaryLabel = computed(() =>
  [props.milestone.code, status.value, validityNote.value]
    .filter(Boolean)
    .join(' · '),
)
</script>

<template>
  <details class="milestone" :data-state="milestone.state">
    <summary :aria-label="summaryLabel">
      <span class="milestone-marker" aria-hidden="true">
        <UIcon
          v-if="milestone.state === 'earned'"
          :name="
            milestone.validity === 'expired'
              ? 'lucide:rotate-ccw'
              : 'lucide:check'
          "
        />
        <span v-else-if="milestone.state === 'studying'" />
      </span>
      <span class="milestone-label">
        <span class="milestone-code">{{ milestone.code }}</span>
        <span
          v-if="!upcoming || milestone.state === 'studying'"
          class="milestone-status"
        >
          {{ upcoming ? labels.studying : status }}
        </span>
        <span v-if="validityNote" class="milestone-status">
          {{ validityNote }}
        </span>
      </span>
      <UIcon
        class="milestone-chevron"
        name="lucide:chevron-down"
        aria-hidden="true"
      />
    </summary>
    <div class="milestone-detail">
      <p class="milestone-title">{{ milestone.title }}</p>
      <p>{{ milestone.focus }}</p>
      <CertificationActions
        :program-url="milestone.programUrl"
        :code="milestone.code"
      />
      <NuxtLink
        v-if="milestone.path"
        :to="milestone.path"
        class="portfolio-text-link"
      >
        {{ milestone.code }} details
        <UIcon name="lucide:arrow-right" aria-hidden="true" />
      </NuxtLink>
    </div>
  </details>
</template>

<style scoped>
.milestone {
  --marker-size: var(--portfolio-journey-marker);
  position: relative;
  min-width: 0;
}

.milestone summary {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-content: start;
  align-items: start;
  gap: 0.2rem;
  min-height: var(--portfolio-target-size);
  border-radius: var(--portfolio-button-radius);
  cursor: pointer;
  list-style: none;
}

.milestone summary::-webkit-details-marker {
  display: none;
}

.milestone-marker {
  z-index: 1;
  display: grid;
  grid-column: 1 / -1;
  place-items: center;
  width: var(--marker-size);
  height: var(--marker-size);
  margin-block-end: 0.4rem;
  border: 1px solid var(--portfolio-field-outline);
  border-radius: 0.45rem;
  background: var(--portfolio-page);
  color: var(--portfolio-accent);
}

.milestone-marker .iconify {
  font-size: 1.1rem;
}

[data-state='earned'] .milestone-marker,
[data-state='studying'] .milestone-marker {
  border-color: var(--portfolio-accent);
  background: var(--portfolio-secondary);
}

[data-state='studying'] .milestone-marker {
  border-width: 2px;
  border-radius: 50%;
}

[data-state='studying'] .milestone-marker span {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: currentColor;
  border: 1px solid currentColor;
}

.milestone-label {
  display: grid;
  gap: 0.12rem;
}

.milestone-code {
  font: 1rem var(--font-mono);
}

.milestone-status {
  color: var(--portfolio-muted);
  font-size: 0.875rem;
  line-height: 1.4;
}

.milestone-chevron {
  align-self: start;
  margin: 0.2rem 0.25rem 0 0;
  color: var(--portfolio-accent);
}

.milestone[open] .milestone-chevron {
  transform: rotate(180deg);
}

.milestone-detail {
  margin-block-start: 0.65rem;
  padding-block-start: 0.65rem;
  border-block-start: 1px solid var(--portfolio-divider);
  color: var(--portfolio-muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

.milestone-title {
  margin-block-end: 0.35rem;
  color: var(--portfolio-text);
  font-weight: 625;
}

.milestone-detail :deep(.portfolio-text-link) {
  display: flex;
  width: fit-content;
  font-size: inherit;
}

@media (max-width: 780px) {
  .milestone summary {
    grid-template-columns: var(--marker-size) minmax(0, 1fr) auto;
    align-items: start;
    column-gap: 0.8rem;
  }

  .milestone-marker {
    grid-column: auto;
    margin-block-end: 0;
  }

  .milestone-detail {
    margin-inline-start: calc(var(--marker-size) + 0.8rem);
  }
}
</style>
