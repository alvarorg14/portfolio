<script setup lang="ts">
defineProps<{ programUrl: string; verificationUrl?: string; code: string }>()
</script>

<template>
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
