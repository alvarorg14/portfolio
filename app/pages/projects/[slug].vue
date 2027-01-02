<script setup lang="ts">
import loaders from '#build/case-loaders'
import { articleSections, type ProjectDetail } from '#shared/content/views'
import { projectPath } from '#shared/content/paths'
import type { catalogQuery } from '#shared/content/catalog'

definePageMeta({ key: (route) => route.path })

const route = useRoute()
const slug = route.params.slug
const available: Record<string, (() => Promise<ProjectDetail>) | undefined> =
  loaders
const load =
  typeof slug === 'string' && Object.hasOwn(available, slug)
    ? available[slug]
    : undefined
if (!load) throw createError({ statusCode: 404, fatal: true })

const retry = useState<string>('route-retry', () => '')
const project = await load().catch((error: unknown) => {
  if (import.meta.server) throw error
  retry.value = projectPath(slug as string)
  throw createError({ statusCode: 503, fatal: true })
})
const catalogReturn = useState<ReturnType<typeof catalogQuery>>(
  'catalog-return',
  () => ({}),
)
const backDestination = computed(() => ({
  path: '/projects/',
  query: catalogReturn.value,
}))

const statusLabels = {
  active: 'Active',
  'early-stage': 'Early stage',
  demonstration: 'Thesis demonstration',
  archived: 'Archived',
} satisfies Record<NonNullable<ProjectDetail['status']>, string>
</script>

<template>
  <article class="portfolio-container portfolio-page project-page">
    <NuxtLink :to="backDestination" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      Back to projects
    </NuxtLink>

    <header class="project-intro">
      <div>
        <p v-if="project.status" class="portfolio-meta project-status">
          {{ statusLabels[project.status] }}
        </p>
        <h1 class="portfolio-display">{{ project.title }}</h1>
        <p class="portfolio-page-intro">{{ project.summary }}</p>
        <ul class="portfolio-meta portfolio-tags" aria-label="Technologies">
          <li v-for="technology in project.technologies" :key="technology">
            {{ technology }}
          </li>
        </ul>
        <a :href="project.source.url" class="portfolio-text-link">
          {{
            project.source.kind === 'org'
              ? 'View GitHub organization'
              : 'View on GitHub'
          }}
          <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
        </a>
        <RepositoryFacts v-if="project.github" :facts="project.github" />
      </div>
      <img
        :src="`/images/projects/${project.illustrationKey}.svg`"
        alt=""
        width="400"
        height="180"
      />
    </header>

    <div class="case-study">
      <section
        v-for="[key, title] in articleSections"
        :id="key === 'tradeOff' ? 'trade-off' : key"
        :key="key"
      >
        <h2 class="portfolio-heading">{{ title }}</h2>
        <p
          v-for="(paragraph, index) in project.article.sections[key]"
          :key="index"
        >
          <template v-for="(part, position) in paragraph" :key="position"
            ><a v-if="part.href" :href="part.href">{{ part.text }}</a
            ><template v-else>{{ part.text }}</template></template
          >
        </p>
      </section>
      <section id="evidence">
        <h2 class="portfolio-heading">Evidence</h2>
        <ul>
          <li v-for="evidence in project.article.evidence" :key="evidence.url">
            <a class="portfolio-text-link" :href="evidence.url">
              {{ evidence.label }}
              <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
            </a>
          </li>
        </ul>
      </section>

      <section v-if="project.academicDegrees.length">
        <h2 class="portfolio-heading">Academic context</h2>
        <ul role="list">
          <li v-for="degree in project.academicDegrees" :key="degree.id">
            <PortfolioDestination
              :href="degree.path"
              class="portfolio-text-link"
            >
              {{ degree.title }}
              <UIcon name="lucide:arrow-right" aria-hidden="true" />
            </PortfolioDestination>
          </li>
        </ul>
      </section>

      <nav class="project-next" aria-label="Next project">
        <NuxtLink :to="project.next.path" class="portfolio-text-link">
          Next project <span>{{ project.next.title }}</span>
          <UIcon name="lucide:arrow-right" aria-hidden="true" />
        </NuxtLink>
      </nav>
    </div>
  </article>
</template>

<style scoped>
.project-intro {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.35rem, 5vw, 4rem);
  margin-block: 0.75rem 2rem;
  padding-block-end: 2rem;
  border-block-end: 1px solid var(--portfolio-divider);
}

.project-intro img {
  width: 100%;
  height: auto;
  border: 1px solid var(--portfolio-divider);
  border-radius: var(--portfolio-card-radius);
}

.project-status {
  margin-block-end: 0.5rem;
  color: var(--portfolio-accent);
}

.project-intro .portfolio-tags {
  margin-block-start: 1rem;
}

.case-study {
  max-width: var(--portfolio-reading-width);
  margin-inline: auto;
}

.case-study section + section {
  margin-block-start: 1.65rem;
}

.case-study p {
  margin-block-start: 0.5rem;
  color: var(--portfolio-muted);
}

.case-study p a {
  color: var(--portfolio-accent);
  text-decoration: underline;
  overflow-wrap: anywhere;
}

.case-study .iconify {
  flex: none;
}

.project-next {
  margin-block-start: 1.5rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.project-next a {
  flex-wrap: wrap;
  margin-block-start: 0.7rem;
}

.project-next span {
  color: var(--portfolio-text);
}

@media (max-width: 780px) {
  .project-intro {
    grid-template-columns: minmax(0, 1fr);
  }
  .project-intro img {
    max-width: 32rem;
  }
}
</style>
