<script setup lang="ts">
import { primaryActivation } from '#shared/content/interactions'

const { href } = defineProps<{ href: string }>()
const { navigate, ready } = usePortfolioInteractions()

function follow(event: MouseEvent) {
  if (!ready.value || !primaryActivation(event)) return
  event.preventDefault()
  void navigate(href)
}
</script>

<template>
  <a :href="href" @click="follow"><slot /></a>
</template>
