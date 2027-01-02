<script setup lang="ts">
import cards from '#build/certification-cards'
import journey from '#build/certification-journey'
import { credentialValidity } from '#shared/content/certifications'
import type { CertificationCard } from '#shared/content/views'

const asOf = useCertificationDate(journey.buildDate)
const credentials = computed<CertificationCard[]>(() =>
  cards.filter(
    (credential) => credentialValidity(credential, asOf.value) !== 'unearned',
  ),
)
</script>

<template>
  <div class="portfolio-container portfolio-page credentials-page">
    <NuxtLink to="/#certifications" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      Back to homepage
    </NuxtLink>
    <h1 class="portfolio-display">Certifications</h1>
    <p class="portfolio-page-intro">
      My professional certifications and what I’m working on next.
    </p>

    <section aria-labelledby="earned-certifications" class="credential-list">
      <h2 id="earned-certifications" class="portfolio-heading">
        Earned certifications
      </h2>
      <ul v-if="credentials.length" role="list">
        <li
          v-for="credential in credentials"
          :key="credential.id"
          class="credential-row"
        >
          <CertificationMark
            :badge-path="credential.badgePath"
            :code="credential.code"
          />
          <div class="credential-copy">
            <h3>{{ credential.title }}</h3>
            <p>{{ credential.issuer }}</p>
            <CertificationStatus :award="credential" :as-of="asOf" />
            <p v-if="credential.summary" class="credential-summary">
              {{ credential.summary }}
            </p>
            <div class="credential-links">
              <NuxtLink
                :to="credential.path"
                :aria-label="`View details for ${credential.code}`"
                class="portfolio-text-link"
              >
                View details
                <UIcon name="lucide:arrow-right" aria-hidden="true" />
              </NuxtLink>
              <CertificationActions
                :program-url="credential.programUrl"
                :verification-url="credential.verificationUrl"
                :certificate-path="credential.certificatePath"
                :code="credential.code"
              />
            </div>
          </div>
        </li>
      </ul>
      <p v-else class="portfolio-page-intro">
        No earned certifications are published yet.
      </p>
    </section>

    <CertificationJourney :as-of="asOf" />
  </div>
</template>

<style scoped>
.credentials-page {
  container-type: inline-size;
}

.credentials-page > h1 {
  margin-block-start: 0.35rem;
  font-size: min(var(--portfolio-display-size), 12cqi);
  overflow-wrap: anywhere;
}

.credential-list {
  margin-block-start: 2.25rem;
}

.credential-row {
  --certification-mark-size: clamp(5.5rem, 9vw, 7rem);
  display: grid;
  grid-template-columns: var(--certification-mark-size) minmax(0, 1fr);
  align-items: start;
  gap: 0.85rem clamp(1rem, 3vw, 2rem);
  padding-block-start: 1.25rem;
  margin-block-start: 1.1rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.credential-copy p:not(.certification-status) {
  color: var(--portfolio-muted);
}

.credential-copy h3 {
  font-size: clamp(1.1rem, 2vw, 1.4rem);
  font-weight: 650;
  line-height: 1.35;
}

.credential-copy h3 + p,
.credential-summary,
.credential-copy :deep(.certification-status) {
  margin-block-start: 0.35rem;
}

.credential-links {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.15rem;
}

@container (width <= 27rem) {
  .credential-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
