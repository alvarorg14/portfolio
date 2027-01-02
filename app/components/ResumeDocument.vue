<script setup lang="ts">
import { primaryActivation } from '#shared/content/interactions'
import { contributionAction, type Resume } from '#shared/content/views'

const { resume, preview = false } = defineProps<{
  resume: Resume
  preview?: boolean
}>()
const emit = defineEmits<{ navigate: [string] }>()
const title = computed(() => (preview ? 'h3' : 'h1'))
const sectionHeading = computed(() => (preview ? 'h4' : 'h2'))
const itemHeading = computed(() => (preview ? 'h5' : 'h3'))

function follow(event: MouseEvent, path: string) {
  if (!preview || !primaryActivation(event)) return
  event.preventDefault()
  emit('navigate', path)
}

function portfolioLink(path: string) {
  return new URL(path, resume.profile.links.portfolio).href
}
</script>

<template>
  <article class="resume-document portfolio-card" data-resume-document>
    <header>
      <component :is="title" class="portfolio-display resume-title">{{
        resume.profile.displayName
      }}</component>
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
      <component
        :is="sectionHeading"
        class="portfolio-heading resume-section-title"
        >Experience</component
      >
      <ul class="resume-entries">
        <li v-for="role in resume.experience" :key="role.id">
          <div class="resume-row">
            <component :is="itemHeading" class="resume-item-title">
              <a
                :href="role.path"
                class="resume-screen-link"
                @click="follow($event, role.path)"
                >{{ role.title }}</a
              >
              <a
                v-if="!preview"
                :href="portfolioLink(role.path)"
                class="resume-print-link"
                >{{ role.title }}</a
              >
              <span> · {{ role.employer }}</span>
            </component>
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

    <section v-if="resume.certifications.length">
      <component
        :is="sectionHeading"
        class="portfolio-heading resume-section-title"
        >Certifications</component
      >
      <ul class="resume-entries">
        <li
          v-for="certification in resume.certifications"
          :key="certification.id"
        >
          <div class="resume-row">
            <component :is="itemHeading" class="resume-item-title">
              <a
                :href="certification.path"
                class="resume-screen-link"
                @click="follow($event, certification.path)"
                >{{ certification.title }}</a
              >
              <a
                v-if="!preview"
                :href="portfolioLink(certification.path)"
                class="resume-print-link"
                >{{ certification.title }}</a
              >
            </component>
            <EditorialPeriod :start="certification.issued" />
          </div>
          <p>{{ certification.issuer }}</p>
        </li>
      </ul>
    </section>

    <section>
      <component
        :is="sectionHeading"
        class="portfolio-heading resume-section-title"
        >Education</component
      >
      <ul class="resume-entries">
        <li v-for="degree in resume.education" :key="degree.id">
          <div class="resume-row">
            <component :is="itemHeading" class="resume-item-title">
              <a
                :href="degree.path"
                class="resume-screen-link"
                @click="follow($event, degree.path)"
                >{{ degree.title }}</a
              >
              <a
                v-if="!preview"
                :href="portfolioLink(degree.path)"
                class="resume-print-link"
                >{{ degree.title }}</a
              >
            </component>
            <EditorialPeriod :start="degree.start" :end="degree.end" />
          </div>
          <p>
            {{ degree.issuer
            }}<template v-if="degree.summary"> · {{ degree.summary }}</template>
          </p>
          <template
            v-for="project in degree.relatedProjects"
            :key="project.slug"
          >
            <a
              :href="project.path"
              class="resume-screen-link"
              @click="follow($event, project.path)"
              >{{ project.title }}</a
            >
            <a
              v-if="!preview"
              :href="portfolioLink(project.path)"
              class="resume-print-link"
              >{{ project.title }}</a
            >
          </template>
        </li>
      </ul>
    </section>

    <section>
      <component
        :is="sectionHeading"
        class="portfolio-heading resume-section-title"
        >Skills &amp; languages</component
      >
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
      <component
        :is="sectionHeading"
        class="portfolio-heading resume-section-title"
        >{{
          resume.contributions.length
            ? 'Open source & selected projects'
            : 'Selected projects'
        }}</component
      >
      <ul v-if="resume.contributions.length" class="resume-entries">
        <li v-for="contribution in resume.contributions" :key="contribution.id">
          <component :is="itemHeading" class="resume-item-title">{{
            contribution.title
          }}</component>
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
          <a
            :href="project.path"
            class="resume-screen-link"
            @click="follow($event, project.path)"
            >{{ project.title }}</a
          >
          <a
            v-if="!preview"
            :href="portfolioLink(project.path)"
            class="resume-print-link"
            >{{ project.title }}</a
          >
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

.resume-document .resume-title {
  font-size: clamp(2rem, 5vw, 3.5rem);
  overflow-wrap: anywhere;
}

.resume-document
  :is(.resume-title, .resume-section-title, .resume-item-title, dt, strong) {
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

.resume-document .resume-section-title {
  margin-block-end: 0.65rem;
  font-size: clamp(1.3rem, 3.5vw, 1.65rem);
}

.resume-document .resume-item-title,
.resume-document dt {
  font-weight: 650;
}

.resume-document .resume-item-title span {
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

.resume-document .resume-print-link {
  display: none;
}

@media print {
  .resume-document .resume-screen-link {
    display: none;
  }
  .resume-document .resume-print-link {
    display: inline;
  }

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

  .resume-document .resume-title {
    font-size: 25pt;
  }
  .resume-document .resume-section-title {
    font-size: 13pt;
    margin-block-end: 3pt;
  }
  .resume-document .resume-item-title {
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
