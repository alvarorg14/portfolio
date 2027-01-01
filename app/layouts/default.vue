<template>
  <div>
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-10 focus:rounded focus:bg-surface focus:p-3 focus:text-ink"
    >
      Skip to content
    </a>
    <main id="main-content" tabindex="-1">
      <slot />
    </main>
  </div>
</template>
