<script setup lang="ts">
import identity from '#build/identity'

providePortfolioInteractions()
</script>

<template>
  <div>
    <div id="home" ref="site" tabindex="-1">
      <a
        href="#main-content"
        class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:rounded focus:bg-surface focus:p-3 focus:text-ink"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" tabindex="-1">
        <slot />
      </main>
      <SiteFooter :display-name="identity.displayName" />
    </div>
    <PortfolioDialog />
  </div>
</template>
