<script setup lang="ts">
import resume from '#build/resume'
import { resumeFilename } from '#shared/content/interactions'

const ready = ref(false)
onMounted(() => {
  ready.value = true
})

useSeoMeta({
  title: `Résumé — ${resume.profile.displayName}`,
  description: `Professional experience, education, skills and open-source work by ${resume.profile.displayName}.`,
})
useHead({
  link: [
    {
      rel: 'canonical',
      href: new URL('/resume/', resume.profile.links.portfolio).href,
    },
  ],
})

function printResume() {
  window.print()
}
</script>

<template>
  <div class="portfolio-container portfolio-page resume-page">
    <div class="resume-controls">
      <div>
        <NuxtLink to="/" class="portfolio-text-link">
          <UIcon name="lucide:arrow-left" aria-hidden="true" />
          Back to home
        </NuxtLink>
      </div>
      <div class="resume-actions">
        <UButton
          to="/resume.pdf"
          external
          :download="resumeFilename"
          icon="lucide:download"
          class="portfolio-button portfolio-button--primary"
        >
          Download PDF
        </UButton>
        <UButton
          v-if="ready"
          type="button"
          icon="lucide:printer"
          variant="ghost"
          class="portfolio-button portfolio-button--secondary"
          @click="printResume"
        >
          Print
        </UButton>
      </div>
    </div>
    <ResumeDocument :resume="resume" />
  </div>
</template>

<style scoped>
.resume-page {
  max-width: 56rem;
}

.resume-controls,
.resume-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
}

.resume-controls {
  justify-content: space-between;
  margin-block-end: 1.25rem;
}

@page {
  size: A4 portrait;
  margin: 14mm;
}

@media print {
  .resume-controls {
    display: none;
  }
  .resume-page {
    max-width: none;
    width: auto;
    padding: 0;
    margin: 0;
  }
}
</style>
