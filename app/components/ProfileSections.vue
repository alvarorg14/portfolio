<script setup lang="ts">
import type { Homepage } from '#shared/content/views'

defineProps<{
  experience: Homepage['experience']
  education: Homepage['education']
  certifications: Homepage['certifications']
  about: Homepage['profile']['about']
  links: Homepage['profile']['links']
}>()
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
      <ul class="profile-rows">
        <li v-for="role in experience" :key="role.id">
          <EditorialPeriod :start="role.start" :end="role.end" />
          <h3>
            {{ role.title }} <span>at {{ role.employer }}</span>
          </h3>
          <p
            v-for="highlight in role.highlights"
            :key="highlight"
            class="row-copy"
          >
            {{ highlight }}
          </p>
        </li>
      </ul>
    </div>
  </section>

  <section
    id="education"
    class="portfolio-section"
    aria-labelledby="education-heading"
    tabindex="-1"
  >
    <div class="portfolio-container profile-layout">
      <h2 id="education-heading" class="portfolio-heading">
        Education &amp; certifications
      </h2>
      <ul class="profile-rows">
        <li v-for="certification in certifications" :key="certification.id">
          <EditorialPeriod :start="certification.issued" />
          <h3>{{ certification.title }}</h3>
          <p class="row-copy">{{ certification.issuer }}</p>
        </li>
        <li v-for="degree in education" :key="degree.id">
          <EditorialPeriod :start="degree.start" :end="degree.end" />
          <h3>{{ degree.title }}</h3>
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

.profile-rows li + li {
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

.profile-rows h3 span,
.row-copy,
.about-copy {
  color: var(--portfolio-muted);
}

.profile-rows h3 span {
  font-weight: 500;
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
