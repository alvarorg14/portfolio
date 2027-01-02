<script setup lang="ts">
import journey from '#build/certification-journey'
import { displayPeriod } from '#shared/content/editorial-date'
import type { Homepage } from '#shared/content/views'
import {
  credentialValidity,
  displayCalendarDate,
  selectJourney,
} from '#shared/content/certifications'
import {
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
  journeyPath,
} from '#shared/content/paths'

const props = defineProps<{
  experience: Homepage['experience']
  education: Homepage['education']
  certifications: Homepage['certifications']
  about: Homepage['profile']['about']
  links: Homepage['profile']['links']
}>()
const asOf = useCertificationDate(journey.buildDate)
const progress = computed(() =>
  selectJourney(journey.awards, journey, asOf.value),
)
const earned = computed(() =>
  props.certifications.filter(
    (credential) => credentialValidity(credential, asOf.value) !== 'unearned',
  ),
)
</script>

<template>
  <section
    id="experience"
    class="portfolio-section"
    aria-labelledby="experience-heading"
    tabindex="-1"
  >
    <div class="portfolio-container profile-layout">
      <h2 id="experience-heading" class="portfolio-heading">Experience</h2>
      <div>
        <ul class="profile-rows" role="list">
          <li v-for="role in experience" :key="role.id">
            <EditorialPeriod :start="role.start" :end="role.end" />
            <h3>
              <template v-if="role.links.length === 1">
                <PortfolioDestination
                  :href="role.links[0]!.path"
                  class="portfolio-text-link"
                >
                  {{ role.title }}
                  <UIcon name="lucide:arrow-right" aria-hidden="true" />
                </PortfolioDestination>
                <span> at {{ role.links[0]!.employer }}</span>
              </template>
              <template v-else>{{ role.title }}</template>
            </h3>
            <p
              v-for="highlight in role.highlights"
              :key="highlight"
              class="row-copy"
            >
              {{ highlight }}
            </p>
            <ul
              v-if="role.links.length > 1"
              class="group-role-links"
              role="list"
            >
              <li v-for="entry in role.links" :key="entry.id">
                <PortfolioDestination
                  :href="entry.path"
                  class="portfolio-text-link"
                >
                  {{ entry.title }} ({{
                    displayPeriod(entry.start, entry.end)
                  }})
                  <UIcon name="lucide:arrow-right" aria-hidden="true" />
                </PortfolioDestination>
              </li>
            </ul>
          </li>
        </ul>
        <PortfolioDestination
          :href="experienceCatalogPath"
          class="portfolio-text-link profile-catalog-link"
        >
          View full experience
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </PortfolioDestination>
      </div>
    </div>
  </section>

  <section
    id="certifications"
    class="portfolio-section"
    aria-labelledby="certifications-heading"
    tabindex="-1"
  >
    <div class="portfolio-container profile-layout">
      <h2 id="certifications-heading" class="portfolio-heading">
        Certifications
      </h2>
      <div>
        <ul v-if="earned.length" class="profile-rows" role="list">
          <li
            v-for="certification in earned"
            :key="certification.id"
            class="home-certification"
          >
            <CertificationMark
              :badge-path="certification.badgePath"
              :code="certification.code"
            />
            <div>
              <h3>
                <NuxtLink
                  :to="certification.path"
                  class="portfolio-text-link"
                  >{{ certification.title }}</NuxtLink
                >
              </h3>
              <p class="row-copy">{{ certification.issuer }}</p>
              <CertificationStatus :award="certification" :as-of="asOf" />
            </div>
          </li>
        </ul>
        <div class="home-journey">
          <NuxtLink :to="journeyPath" class="portfolio-text-link">
            {{ journey.title }}
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </NuxtLink>
          <div class="home-progress" aria-hidden="true">
            <span
              v-for="node in progress.required"
              :key="node.id"
              :data-state="node.state"
            />
          </div>
          <p>
            {{ progress.earned }} of {{ progress.required.length }} required
            certifications earned
            <template v-if="progress.focus">
              · Currently studying {{ progress.focus.code }}</template
            >
          </p>
          <p class="portfolio-meta">
            As of
            <time :datetime="asOf">{{ displayCalendarDate(asOf) }}</time> (UTC)
          </p>
        </div>
        <NuxtLink :to="certificationCatalogPath" class="portfolio-text-link">
          View all certifications
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </NuxtLink>
      </div>
    </div>
  </section>

  <section
    id="education"
    class="portfolio-section"
    aria-labelledby="education-heading"
    tabindex="-1"
  >
    <div class="portfolio-container profile-layout">
      <h2 id="education-heading" class="portfolio-heading">Education</h2>
      <div>
        <ul class="profile-rows" role="list">
          <li v-for="degree in education" :key="degree.id">
            <EditorialPeriod :start="degree.start" :end="degree.end" />
            <h3>
              <PortfolioDestination
                :href="degree.path"
                class="portfolio-text-link"
              >
                {{ degree.title }}
                <UIcon name="lucide:arrow-right" aria-hidden="true" />
              </PortfolioDestination>
            </h3>
            <p class="row-copy">{{ degree.issuer }}</p>
            <NuxtLink
              v-for="project in degree.relatedProjects"
              :key="project.slug"
              class="portfolio-text-link"
              :to="project.path"
            >
              {{
                degree.id === 'devops-masters'
                  ? 'Explore my GitOps thesis'
                  : project.title
              }}
              <UIcon name="lucide:arrow-right" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
        <PortfolioDestination
          :href="educationCatalogPath"
          class="portfolio-text-link profile-catalog-link"
        >
          View all education
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </PortfolioDestination>
      </div>
    </div>
  </section>

  <section
    id="about"
    class="portfolio-section"
    aria-labelledby="about-heading"
    tabindex="-1"
  >
    <div class="portfolio-container profile-layout">
      <h2 id="about-heading" class="portfolio-heading">About me</h2>
      <div class="about-copy">
        <p v-for="paragraph in about" :key="paragraph">{{ paragraph }}</p>
        <div id="contact" class="contact-actions" tabindex="-1">
          <UButton
            :to="links.linkedin"
            icon="lucide:linkedin"
            variant="ghost"
            class="portfolio-button portfolio-button--secondary"
          >
            Connect on LinkedIn
          </UButton>
          <UButton
            :to="links.github"
            icon="lucide:github"
            variant="ghost"
            class="portfolio-button portfolio-button--secondary"
          >
            GitHub
          </UButton>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.profile-layout {
  display: grid;
  grid-template-columns: minmax(0, 33fr) minmax(0, 64fr);
  gap: 1.25rem 3%;
}

.profile-rows > li + li {
  margin-block-start: 1.2rem;
  padding-block-start: 1.2rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.profile-rows h3 {
  margin-block: 0.25rem;
  font-size: 1.125rem;
  font-weight: 625;
  line-height: 1.4;
}

.profile-rows > li:not(.home-certification) h3 .portfolio-text-link {
  display: inline;
  font-size: inherit;
  font-weight: inherit;
  margin: 0;
  padding-block: 0.3rem;
}

.profile-rows > li:not(.home-certification) h3 .portfolio-text-link :deep(svg) {
  display: inline-block;
  vertical-align: middle;
}

.group-role-links {
  margin-block-start: 0.35rem;
}

.group-role-links .portfolio-text-link {
  margin: 0;
}

.profile-catalog-link {
  margin-block-start: 1.15rem;
}

.profile-rows h3 > span,
.row-copy,
.about-copy {
  color: var(--portfolio-muted);
}

.profile-rows h3 > span {
  font-weight: 500;
}

.home-certification {
  --certification-mark-size: 4rem;
  display: grid;
  grid-template-columns: var(--certification-mark-size) minmax(0, 1fr);
  gap: 0.9rem;
  align-items: start;
}

.home-certification h3 {
  margin: 0;
}

.home-certification h3 a {
  font-size: inherit;
  margin: 0;
}

.home-journey {
  margin-block-start: 1.15rem;
  padding-block-start: 0.45rem;
  border-block-start: 1px solid var(--portfolio-divider);
  color: var(--portfolio-muted);
}

.home-progress {
  display: flex;
  gap: 0.25rem;
  width: min(100%, 12rem);
  margin-block: 0.2rem 0.6rem;
}

.home-progress span {
  flex: 1;
  min-width: 0;
  border-block-start: 2px solid var(--portfolio-field-outline);
}

.home-progress span[data-state='earned'] {
  border-color: var(--portfolio-accent);
}

.row-copy {
  font-size: 1rem;
}

.about-copy p + p {
  margin-block-start: 0.85rem;
}

.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-block-start: 1.25rem;
}

@media (max-width: 780px) {
  .profile-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
