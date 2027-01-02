<script setup lang="ts">
defineProps<{
  programUrl: string
  verificationUrl?: string
  certificatePath?: string
  code: string
}>()
</script>

<template>
  <a
    v-if="certificatePath"
    class="portfolio-text-link"
    :aria-label="`View certificate for ${code} (PDF)`"
    :href="certificatePath"
  >
    View certificate (PDF)
    <UIcon name="lucide:file-text" aria-hidden="true" />
  </a>
  <a
    class="portfolio-text-link"
    :aria-label="`Official program for ${code}`"
    :href="programUrl"
  >
    Official program
    <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
  </a>
  <a
    v-if="verificationUrl"
    class="portfolio-text-link"
    :aria-label="`Verify credential for ${code}`"
    :href="verificationUrl"
  >
    Verify credential
    <UIcon name="lucide:arrow-up-right" aria-hidden="true" />
  </a>
</template>
