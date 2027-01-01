<script setup lang="ts">
import DialogDestination from './DialogDestination.vue'
import resume from '#build/resume'
import { resumeFilename } from '#shared/content/interactions'

const { navigate } = usePortfolioInteractions()
</script>

<template>
  <div>
    <div class="dialog-actions mb-3">
      <DialogDestination href="/resume/" class="portfolio-text-link"
        >Open full résumé</DialogDestination
      >
      <a
        href="/resume.pdf"
        :download="resumeFilename"
        class="portfolio-text-link"
      >
        <UIcon name="lucide:download" aria-hidden="true" /> Download PDF
      </a>
    </div>
    <ResumeDocument :resume="resume" preview @navigate="navigate" />
  </div>
</template>
