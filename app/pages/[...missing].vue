<script setup lang="ts">
definePageMeta({
  middleware: () => {
    throw createError({ statusCode: 404, fatal: true })
  },
})
</script>

<template>
  <div />
</template>
