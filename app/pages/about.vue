<script setup lang="ts">
import about from '#build/about'
import { experienceCatalogPath } from '#shared/content/paths'

const { profile, lead, origin, current, lab, closing } = about
</script>

<template>
  <article class="portfolio-container portfolio-page about-page">
    <PortfolioDestination href="/#about" class="portfolio-text-link">
      <UIcon name="lucide:arrow-left" aria-hidden="true" />
      Back to homepage
    </PortfolioDestination>
    <h1 class="portfolio-display">About me</h1>

    <div class="about-layout">
      <div class="about-identity">
        <img :src="profile.avatarPath" width="160" height="160" alt="" />
        <div>
          <p class="about-name">{{ profile.displayName }}</p>
          <p class="portfolio-meta">{{ profile.location }}</p>
        </div>
      </div>

      <div class="about-story">
        <p class="about-lead">{{ lead }}</p>
        <section>
          <h2 class="portfolio-heading">{{ origin.heading }}</h2>
          <p v-for="paragraph in origin.paragraphs" :key="paragraph">
            {{ paragraph }}
          </p>
          <PortfolioDestination
            :href="experienceCatalogPath"
            class="portfolio-text-link"
          >
            View professional experience
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </PortfolioDestination>
        </section>

        <section>
          <h2 class="portfolio-heading">{{ current.heading }}</h2>
          <p v-for="paragraph in current.paragraphs" :key="paragraph">
            {{ paragraph }}
          </p>
          <PortfolioDestination
            :href="current.path"
            class="portfolio-text-link"
          >
            My work at {{ current.employer }}
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </PortfolioDestination>
        </section>

        <section>
          <h2 class="portfolio-heading">{{ lab.heading }}</h2>
          <p>{{ lab.intro }}</p>
          <ul class="about-examples" role="list">
            <li v-for="example in lab.examples" :key="example.path">
              <h3>{{ example.question }}</h3>
              <p>{{ example.text }}</p>
              <PortfolioDestination
                :href="example.path"
                class="portfolio-text-link"
              >
                {{ example.title }}
                <UIcon name="lucide:arrow-right" aria-hidden="true" />
              </PortfolioDestination>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="portfolio-heading">{{ closing.heading }}</h2>
          <p>{{ closing.text }}</p>
          <ProfileContactLinks :links="profile.links" />
          <PortfolioDestination href="/resume/" class="portfolio-text-link">
            View résumé
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </PortfolioDestination>
        </section>
      </div>
    </div>
  </article>
</template>

<style scoped>
.about-page h1 {
  margin-block: 0.65rem 1.6rem;
}

.about-layout {
  display: grid;
  grid-template-columns: minmax(0, 12rem) minmax(
      0,
      var(--portfolio-reading-width)
    );
  align-items: start;
  gap: 1.4rem clamp(1.75rem, 5vw, 4.5rem);
}

.about-identity img {
  width: var(--portfolio-about-portrait);
  height: auto;
  aspect-ratio: 1;
  object-fit: cover;
  border: 1px solid var(--portfolio-outline);
  border-radius: 50%;
}

.about-name {
  margin-block-start: 0.65rem;
  font-weight: 625;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.about-story p {
  color: var(--portfolio-muted);
}

.about-story .about-lead {
  color: var(--portfolio-text);
  font-size: clamp(1.125rem, 2vw, 1.35rem);
}

.about-story section {
  margin-block-start: clamp(1.8rem, 4.5vw, 3rem);
}

.about-story section p {
  margin-block-start: 0.7rem;
}

.about-story .portfolio-text-link {
  margin-block-start: 0.4rem;
}

.about-story .portfolio-text-link :deep(svg) {
  flex: none;
}

.about-examples {
  margin-block-start: 1.2rem;
}

.about-examples li + li {
  margin-block-start: 0.65rem;
  padding-block-start: 1.1rem;
  border-block-start: 1px solid var(--portfolio-divider);
}

.about-examples h3 {
  font-size: 1.15rem;
  font-weight: 650;
  line-height: 1.4;
}

@media (width <= 780px) {
  .about-layout {
    grid-template-columns: minmax(0, var(--portfolio-reading-width));
  }

  .about-identity {
    display: grid;
    grid-template-columns: var(--portfolio-about-portrait) minmax(0, 1fr);
    align-items: center;
    gap: 0.85rem;
  }

  .about-name {
    margin: 0;
  }
}
</style>
