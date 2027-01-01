<script setup lang="ts">
import { primaryActivation } from '#shared/content/interactions'
import type { Homepage } from '#shared/content/views'

defineProps<{
  profile: Homepage['profile']
  currentEmployer: Homepage['currentEmployer']
}>()
const { ready, show } = usePortfolioInteractions()

function previewResume(event: MouseEvent) {
  if (!ready.value || !primaryActivation(event)) return
  event.preventDefault()
  show({ kind: 'resume' }, event.currentTarget as HTMLElement)
}
</script>

<template>
  <section class="portfolio-hero" aria-labelledby="hero-heading">
    <div class="portfolio-container hero-grid">
      <div class="hero-copy">
        <div class="identity">
          <img
            :src="profile.avatarPath"
            class="portrait"
            alt=""
            width="160"
            height="160"
            loading="eager"
          />
          <div>
            <p class="identity-name">{{ profile.displayName }}</p>
            <p class="identity-location">
              <UIcon name="lucide:map-pin" aria-hidden="true" />
              {{ profile.location }}
            </p>
          </div>
        </div>

        <h1 id="hero-heading" class="portfolio-display">
          {{ profile.headline[0] }}<br />
          <span class="portfolio-gradient">{{ profile.headline[1] }}</span><span
            class="text-accent"
            aria-hidden="true"
            >_</span
          >
        </h1>
        <p class="hero-intro">
          {{ profile.introduction }} {{ profile.currentRoleIntro }}
          <strong>{{ currentEmployer }}</strong>.
        </p>

        <div class="hero-actions">
          <div class="section-actions">
            <UButton
              to="#projects"
              external
              icon="lucide:layers"
              class="portfolio-button portfolio-button--primary"
            >
              View projects
            </UButton>
            <a
              href="/resume/"
              class="portfolio-button portfolio-button--secondary inline-flex items-center text-sm font-medium"
              :aria-haspopup="ready ? 'dialog' : undefined"
              @click="previewResume"
            >
              <UIcon name="lucide:file-text" aria-hidden="true" />
              Résumé
            </a>
          </div>
          <div class="social-actions">
            <a
              class="portfolio-icon-control"
              :href="profile.links.github"
              aria-label="GitHub"
            >
              <UIcon name="lucide:github" aria-hidden="true" />
            </a>
            <a
              class="portfolio-icon-control"
              :href="profile.links.linkedin"
              aria-label="LinkedIn"
            >
              <UIcon name="lucide:linkedin" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
      <PlatformStack />
    </div>
  </section>
</template>

<style scoped>
.portfolio-hero {
  padding-block: var(--portfolio-hero-space);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 52fr) minmax(0, 48fr);
  align-items: center;
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.identity {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  margin-block-end: 1.55rem;
}

.portrait {
  width: 4.1875rem;
  height: auto;
  border: 1px solid var(--portfolio-outline);
  border-radius: 50%;
}

.identity-name {
  font-size: 0.9375rem;
  font-weight: 625;
}

.identity-location {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-block-start: 0.125rem;
  color: var(--portfolio-muted);
  font-size: 0.875rem;
}

.hero-intro {
  max-width: 29em;
  margin-block-start: 1.25rem;
  color: var(--portfolio-muted);
}

.hero-intro strong {
  color: var(--portfolio-text);
  font-weight: 650;
}

.hero-actions,
.section-actions,
.social-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.hero-actions {
  gap: 0.6rem 0.75rem;
  margin-block-start: 1.65rem;
}

.section-actions {
  gap: 0.65rem;
}

.social-actions::before {
  width: 1px;
  height: 1.5rem;
  margin-inline-end: 0.45rem;
  background: var(--portfolio-divider);
  content: '';
}

@media (max-width: 780px) {
  .portfolio-hero {
    padding-block: 2.6875rem 1rem;
  }

  .hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }

  .identity {
    margin-block-end: 1.25rem;
  }

  .portrait {
    width: 3.625rem;
  }

  .hero-intro {
    margin-block-start: 1rem;
  }

  .hero-actions {
    margin-block-start: 1.15rem;
  }

  .social-actions::before {
    display: none;
  }
}
</style>
