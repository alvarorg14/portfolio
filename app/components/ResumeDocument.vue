<script setup lang="ts">
import { contributionAction, type Resume } from '#shared/content/views'

const { resume } = defineProps<{ resume: Resume }>()

function portfolioLink(path: string) {
  return new URL(path, resume.profile.links.portfolio).href
}
</script>

<template>
  <article class="resume-document portfolio-card" data-resume-document>
    <header>
      <h1 class="portfolio-display">{{ resume.profile.displayName }}</h1>
      <p class="resume-headline">{{ resume.profile.headline.join(' · ') }}</p>
      <ul class="resume-contact" aria-label="Public contact links">
        <li>{{ resume.profile.location }}</li>
        <li><a :href="resume.profile.links.portfolio">Portfolio</a></li>
        <li><a :href="resume.profile.links.github">GitHub</a></li>
        <li><a :href="resume.profile.links.linkedin">LinkedIn</a></li>
      </ul>
      <p class="resume-summary">
        {{ resume.introduction }} {{ resume.currentRoleIntro }}
        <strong>{{ resume.currentEmployer }}</strong>.
      </p>
    </header>

    <section>
      <h2 class="portfolio-heading">Experience</h2>
      <ul class="resume-entries">
        <li v-for="role in resume.experience" :key="role.id">
          <div class="resume-row">
            <h3>
              {{ role.title }} <span>· {{ role.employer }}</span>
            </h3>
            <EditorialPeriod :start="role.start" :end="role.end" />
          </div>
          <ul class="role-highlights">
            <li v-for="highlight in role.highlights" :key="highlight">
              {{ highlight }}
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <section>
      <h2 class="portfolio-heading">Education &amp; certifications</h2>
      <ul class="resume-entries">
        <li v-for="degree in resume.education" :key="degree.id">
          <div class="resume-row">
            <h3>{{ degree.title }}</h3>
            <EditorialPeriod :start="degree.start" :end="degree.end" />
          </div>
          <p>
            {{ degree.issuer
            }}<template v-if="degree.summary"> · {{ degree.summary }}</template>
          </p>
          <a
            v-for="project in degree.relatedProjects"
            :key="project.slug"
            :href="portfolioLink(project.path)"
            >{{ project.title }}</a
          >
        </li>
        <li
          v-for="certification in resume.certifications"
          :key="certification.id"
        >
          <div class="resume-row">
            <h3>{{ certification.title }}</h3>
            <EditorialPeriod :start="certification.issued" />
          </div>
          <p>{{ certification.issuer }}</p>
        </li>
      </ul>
    </section>

    <section>
      <h2 class="portfolio-heading">Skills &amp; languages</h2>
      <dl class="resume-skills">
        <div v-for="group in resume.skills" :key="group.id">
          <dt>{{ group.label }}</dt>
          <dd>{{ group.technologies.join(', ') }}</dd>
        </div>
        <div>
          <dt>Languages</dt>
          <dd>
            {{
              resume.profile.languages
                .map(({ name, proficiency }) =>
                  proficiency ? `${name} (${proficiency})` : name,
                )
                .join(', ')
            }}
          </dd>
        </div>
      </dl>
    </section>

    <section>
      <h2 class="portfolio-heading">Open source &amp; selected projects</h2>
      <ul class="resume-entries">
        <li v-for="contribution in resume.contributions" :key="contribution.id">
          <h3>{{ contribution.title }}</h3>
          <p>
            {{ contribution.summary }}
            <a :href="contribution.pullRequestUrl">{{
              contributionAction(contribution.pullRequestUrl)
            }}</a>
          </p>
        </li>
      </ul>
      <ul class="resume-projects" aria-label="Selected projects">
        <li v-for="project in resume.projects" :key="project.slug">
          <a :href="portfolioLink(project.path)">{{ project.title }}</a>
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
.resume-document {
  --resume-section-gap: 1.65rem;
  --resume-entry-gap: 1rem;
  padding: clamp(1.1rem, 4.5vw, 3.25rem);
  font-size: 1rem;
  color: var(--portfolio-muted);
}

.resume-document h1 {
  font-size: clamp(2rem, 5vw, 3.5rem);
  overflow-wrap: anywhere;
}

.resume-document :is(h1, h2, h3, dt, strong) {
  color: var(--portfolio-text);
}

.resume-headline {
  margin-block-start: 0.35rem;
  font-weight: 575;
}

.resume-document a {
  color: var(--portfolio-accent);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.resume-contact,
.resume-projects {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.85rem;
  align-items: center;
}

.resume-contact a,
.resume-projects a {
  display: inline-flex;
  min-height: var(--portfolio-target-size);
  align-items: center;
}

.resume-summary {
  margin-block-start: 0.3rem;
}

.resume-document section {
  margin-block-start: var(--resume-section-gap);
  padding-block-start: var(--resume-section-gap);
  border-block-start: 1px solid var(--portfolio-divider);
}

.resume-document h2 {
  margin-block-end: 0.65rem;
  font-size: clamp(1.3rem, 3.5vw, 1.65rem);
}

.resume-document h3,
.resume-document dt {
  font-weight: 650;
}

.resume-document h3 span {
  color: var(--portfolio-muted);
  font-weight: 525;
}

.resume-entries > li + li {
  margin-block-start: var(--resume-entry-gap);
}

.resume-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 0 0.7rem;
}

.resume-row :deep(time) {
  white-space: nowrap;
}

.role-highlights {
  list-style: disc;
  padding-inline-start: 1.15em;
}

.resume-skills div {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.55rem;
}

@media print {
  .resume-document {
    --portfolio-text: var(--portfolio-print-text);
    --portfolio-muted: var(--portfolio-print-muted);
    --portfolio-accent: var(--portfolio-print-link);
    --portfolio-divider: var(--portfolio-print-divider);
    --resume-section-gap: 8pt;
    --resume-entry-gap: 5pt;
    padding: 0;
    border: 0;
    background: white;
    font-size: 10pt;
    line-height: 1.34;
  }

  .resume-document h1 {
    font-size: 25pt;
  }
  .resume-document h2 {
    font-size: 13pt;
    margin-block-end: 3pt;
  }
  .resume-document h3 {
    font-size: 10pt;
  }
  .resume-document :is(h1, h2, h3) {
    break-after: avoid;
  }
  .resume-entries > li {
    break-inside: avoid;
  }
  .resume-contact a,
  .resume-projects a {
    min-height: 0;
  }
  .resume-row :deep(.portfolio-meta) {
    font-family: var(--font-sans);
    font-size: 9.5pt;
  }
}
</style>
