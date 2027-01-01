<script setup lang="ts">
useSeoMeta({
  title: 'Portfolio design system',
  description:
    'Typography, colors, and controls for Álvaro Rodríguez González’s portfolio.',
})
</script>

<template>
  <div>
    <section class="portfolio-container showcase-intro">
      <img src="/images/monogram.svg" width="54" height="32" alt="" />
      <h1 class="portfolio-display mt-8">
        Portfolio <span class="portfolio-gradient">design system</span>
      </h1>
      <p class="mt-4 max-w-xl text-muted">
        Typography, colors, and controls for Álvaro Rodríguez González’s
        portfolio.
      </p>
      <div class="mt-7 flex flex-wrap gap-3">
        <UButton
          to="#color"
          trailing-icon="lucide:arrow-down"
          class="portfolio-button portfolio-button--primary"
        >
          View colors
        </UButton>
        <UButton
          to="#type"
          variant="outline"
          class="portfolio-button portfolio-button--secondary"
        >
          View typography
        </UButton>
      </div>
    </section>

    <section
      id="color"
      class="portfolio-section"
      aria-labelledby="color-heading"
    >
      <div class="portfolio-container">
        <h2 id="color-heading" class="portfolio-heading">
          Colors and surfaces
        </h2>
        <div class="showcase-grid mt-6 grid sm:grid-cols-2">
          <article class="portfolio-card space-y-3 p-5 sm:p-6">
            <h3 class="font-semibold">Dark palette</h3>
            <p class="portfolio-meta">Page #090C12 · Surface #10141D</p>
            <p class="font-medium text-accent">Accent #77AAFF</p>
          </article>
          <article class="light portfolio-card space-y-3 p-5 sm:p-6">
            <h3 class="font-semibold">Light palette</h3>
            <p class="portfolio-meta">Page #F8FAFF · Surface #FFFFFF</p>
            <p class="font-medium text-accent">Accent #2059C2</p>
          </article>
        </div>
      </div>
    </section>

    <section id="type" class="portfolio-section" aria-labelledby="type-heading">
      <div class="portfolio-container">
        <h2 id="type-heading" class="portfolio-heading">Typography</h2>
        <p class="mt-4 text-muted">Inter is used for headings and body text.</p>
        <p class="portfolio-meta mt-3">
          DM Mono is used for dates and technical labels.
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.showcase-intro {
  padding-block: var(--portfolio-hero-space);
}

.showcase-grid {
  gap: var(--portfolio-card-gap);
}
</style>
