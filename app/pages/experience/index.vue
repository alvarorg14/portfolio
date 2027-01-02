<script setup lang="ts">
import experience from '#build/experience-catalog'
</script>

<template>
  <div class="portfolio-container portfolio-page">
    <PortfolioDestination href="/#experience" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      Back to homepage
    </PortfolioDestination>
    <h1 class="portfolio-display background-index-title">
      Professional experience
    </h1>
    <p class="portfolio-page-intro">{{ experience.intro }}</p>

    <ol class="career-timeline" role="list">
      <li
        v-for="group in experience.employers"
        :key="group.roles[0]!.id"
        class="career-employer"
      >
        <h2 class="portfolio-heading">{{ group.employer }}</h2>
        <ol role="list">
          <li v-for="role in group.roles" :key="role.id" class="career-role">
            <EditorialPeriod :start="role.start" :end="role.end" />
            <div class="career-copy">
              <p v-if="role.current" class="portfolio-meta career-current">
                Current role
              </p>
              <h3 class="background-index-entry">
                <PortfolioDestination
                  :href="role.path"
                  class="portfolio-text-link"
                >
                  {{ role.title }}
                  <UIcon name="lucide:arrow-right" aria-hidden="true" />
                </PortfolioDestination>
              </h3>
              <p>{{ role.summary }}</p>
            </div>
          </li>
        </ol>
      </li>
    </ol>

    <PortfolioDestination href="/resume/" class="portfolio-text-link">
      View résumé
      <UIcon name="lucide:arrow-right" aria-hidden="true" />
    </PortfolioDestination>
  </div>
</template>

<style scoped>
.career-timeline {
  --timeline-indent: clamp(1.05rem, 3vw, 2rem);
  margin-block: 1.65rem 1rem;
  max-width: var(--portfolio-reading-width);
  padding-inline-start: var(--timeline-indent);
  border-inline-start: 1px solid var(--portfolio-divider);
}

.career-employer + .career-employer {
  margin-block-start: 1.45rem;
}

.career-role {
  display: grid;
  grid-template-columns: minmax(0, 10.75rem) minmax(0, 1fr);
  gap: 0.1rem 1.1rem;
  position: relative;
  padding-block: 0.7rem 0.4rem;
}

.career-role::before {
  content: '';
  position: absolute;
  inset-inline-start: calc(-1 * var(--timeline-indent) - 0.28rem);
  inset-block-start: 1.08rem;
  width: 0.5rem;
  height: 0.5rem;
  border: 1px solid var(--portfolio-accent);
  border-radius: 50%;
  background: var(--portfolio-page);
}

.career-role + .career-role .career-copy {
  border-block-start: 1px solid var(--portfolio-divider);
  padding-block-start: 0.5rem;
}

.career-copy p {
  color: var(--portfolio-muted);
}

.career-copy .career-current {
  color: var(--portfolio-accent);
}

@media (width <= 560px) {
  .career-role {
    grid-template-columns: minmax(0, 1fr);
  }

  .career-role + .career-role .career-copy {
    border: 0;
    padding: 0;
  }
}
</style>
