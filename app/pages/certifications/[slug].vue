<script setup lang="ts">
import loaders from '#build/certification-loaders'
import journey from '#build/certification-journey'
import {
  certificationCatalogPath,
  certificationPath,
  journeyPath,
} from '#shared/content/paths'
import type { CertificationDetail } from '#shared/content/views'

definePageMeta({ key: (route) => route.path })

const asOf = useCertificationDate(journey.buildDate)
const retry = useState<string>('route-retry', () => '')
const route = useRoute()
const slug = route.params.slug
const available: Record<
  string,
  (() => Promise<CertificationDetail>) | undefined
> = loaders
const load =
  typeof slug === 'string' &&
  Object.hasOwn(available, slug) &&
  route.path === certificationPath(slug)
    ? available[slug]
    : undefined
if (!load) throw createError({ statusCode: 404, fatal: true })
const credential = await load().catch((error: unknown) => {
  if (import.meta.server) throw error
  retry.value = route.path
  throw createError({ statusCode: 503, fatal: true })
})
</script>

<template>
  <article class="portfolio-container portfolio-page">
    <NuxtLink :to="certificationCatalogPath" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      All certifications
    </NuxtLink>
    <header class="credential-intro">
      <div>
        <h1 class="portfolio-display">{{ credential.title }}</h1>
        <p class="portfolio-page-intro">{{ credential.issuer }}</p>
        <CertificationStatus :award="credential" :as-of="asOf" detailed />
        <p v-if="credential.summary" class="credential-summary">
          {{ credential.summary }}
        </p>
        <div class="credential-actions">
          <CertificationActions
            :program-url="credential.programUrl"
            :verification-url="credential.verificationUrl"
            :certificate-path="credential.certificatePath"
            :code="credential.code"
          />
        </div>
      </div>
      <CertificationMark
        :badge-path="credential.badgePath"
        :code="credential.code"
      />
    </header>

    <div class="credential-detail">
      <section v-if="credential.topics?.length" id="topics">
        <h2 class="portfolio-heading">What it covers</h2>
        <ul class="credential-topics">
          <li v-for="topic in credential.topics" :key="topic">{{ topic }}</li>
        </ul>
      </section>
      <section v-if="credential.application" id="application">
        <h2 class="portfolio-heading">How I apply it</h2>
        <p>{{ credential.application }}</p>
      </section>
      <section v-if="credential.preparation" id="preparation">
        <h2 class="portfolio-heading">How I prepared</h2>
        <p>{{ credential.preparation }}</p>
      </section>
      <section v-if="credential.relatedProjects.length" id="related-projects">
        <h2 class="portfolio-heading">Related projects</h2>
        <ul>
          <li v-for="project in credential.relatedProjects" :key="project.slug">
            <NuxtLink :to="project.path" class="portfolio-text-link">
              {{ project.title }}
              <UIcon name="lucide:arrow-right" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
      </section>
      <nav class="credential-next" aria-label="Certification journey">
        <NuxtLink :to="journeyPath" class="portfolio-text-link">
          See my Kubestronaut journey
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </NuxtLink>
      </nav>
    </div>
  </article>
</template>

<style scoped>
.credential-intro {
  --certification-mark-size: clamp(7rem, 11vw, 9rem);
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--certification-mark-size);
  align-items: center;
  gap: 1.1rem clamp(1rem, 6vw, 5rem);
  margin-block: 0.75rem 2rem;
  padding-block-end: 1.75rem;
  border-block-end: 1px solid var(--portfolio-divider);
}

.credential-intro .portfolio-display {
  font-size: clamp(2.4rem, 4.65vw, 4.1rem);
  overflow-wrap: anywhere;
}

.credential-summary,
.credential-intro :deep(.certification-status) {
  margin-block-start: 0.55rem;
}

.credential-summary,
.credential-detail p,
.credential-topics {
  color: var(--portfolio-muted);
}

.credential-actions {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.15rem;
}

.credential-detail {
  max-width: var(--portfolio-reading-width);
  margin-inline: auto;
}

.credential-detail section + section {
  margin-block-start: 1.65rem;
}

.credential-detail p,
.credential-topics {
  margin-block-start: 0.5rem;
}

.credential-topics {
  display: grid;
  gap: 0.3rem;
  padding-inline-start: 1.25rem;
  list-style: disc;
}

.credential-next {
  margin-block-start: 1.5rem;
  padding-block-start: 0.5rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

@media (max-width: 680px) {
  .credential-intro {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
