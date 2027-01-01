<script setup lang="ts">
import homepage from '#build/homepage'

const theme = ref<'dark' | 'light'>('dark')

useHead(() => ({
  htmlAttrs: { class: theme.value },
  meta: [
    {
      name: 'theme-color',
      content: theme.value === 'dark' ? '#090c12' : '#f8faff',
    },
  ],
}))

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div id="home" tabindex="-1">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:rounded focus:bg-surface focus:p-3 focus:text-ink"
    >
      Skip to content
    </a>
    <SiteHeader :theme="theme" @toggle-theme="toggleTheme" />
    <main id="main-content" tabindex="-1">
      <slot />
    </main>
    <SiteFooter :display-name="homepage.profile.displayName" />
  </div>
</template>
