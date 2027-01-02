<script setup lang="ts">
import type { Profile } from '#shared/content/schema'

defineProps<{ links: Profile['links'] }>()
</script>

<template>
  <div class="contact-actions">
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
</template>

<style scoped>
.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-block-start: 1.25rem;
}
</style>
