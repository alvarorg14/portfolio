<script setup lang="ts">
defineProps<{ displayName: string }>()
const { ready, show } = usePortfolioInteractions()
</script>

<template>
  <footer class="site-footer">
    <div class="portfolio-container footer-layout">
      <p>© {{ displayName }}</p>
      <div class="dialog-actions">
        <button
          v-if="ready"
          type="button"
          class="portfolio-text-link"
          aria-haspopup="dialog"
          @click="
            show({ kind: 'terminal' }, $event.currentTarget as HTMLElement)
          "
        >
          <UIcon name="lucide:terminal" aria-hidden="true" /> Open terminal
        </button>
        <a href="#home" class="portfolio-text-link">
          Back to top <UIcon name="lucide:arrow-up" aria-hidden="true" />
        </a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-block-start: 1px solid var(--portfolio-divider);
}

.footer-layout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  column-gap: 1rem;
  padding-block: 0.85rem;
  color: var(--portfolio-muted);
  font-size: 0.875rem;
}
</style>
