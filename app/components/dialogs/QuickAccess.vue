<script setup lang="ts">
import identity from '#build/identity'
import catalog from '#build/catalog'
import certifications from '#build/certification-links'
import background from '#build/background-links'
import { primaryActivation, resumeFilename } from '#shared/content/interactions'
import {
  paletteIndex,
  searchPalette,
  type PaletteOption,
} from '#shared/content/palette'

const { theme, toggleTheme, dismiss, openTerminal, navigate } =
  usePortfolioInteractions()
const query = ref('')
const input = useTemplateRef('input')
const download = useTemplateRef('download')
const active = ref(0)
const groups = computed(() =>
  searchPalette(
    paletteIndex(
      catalog.cards,
      identity.displayName,
      theme.value,
      identity.hasContributions,
      certifications,
      background,
    ),
    query.value,
  ),
)
const options = computed(() => groups.value.flatMap((group) => group.options))
const selected = computed(() => options.value[active.value])
const optionId = (id: string) => `quick-option-${id}`

watch(
  query,
  () => {
    active.value = 0
  },
  { flush: 'sync' },
)

function activate(option?: PaletteOption) {
  if (!option) return
  const destination = option.destination
  switch (destination.kind) {
    case 'link':
      void navigate(destination.href)
      break
    case 'terminal':
      openTerminal()
      break
    case 'theme':
      toggleTheme()
      dismiss()
      break
    case 'download':
      download.value?.click()
      dismiss()
      break
  }
}

function followOption(event: MouseEvent, option: PaletteOption) {
  if (!primaryActivation(event)) return
  event.preventDefault()
  activate(option)
}

function handleKeys(event: KeyboardEvent) {
  if (
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (event.key === 'Enter') {
    event.preventDefault()
    if (!event.repeat) activate(selected.value)
  } else if (
    ['ArrowDown', 'ArrowUp'].includes(event.key) &&
    options.value.length
  ) {
    event.preventDefault()
    const offset = event.key === 'ArrowDown' ? 1 : -1
    active.value = Math.max(
      0,
      Math.min(options.value.length - 1, active.value + offset),
    )
    if (selected.value)
      document
        .getElementById(optionId(selected.value.id))
        ?.scrollIntoView({ block: 'nearest' })
  }
}

function clear() {
  query.value = ''
  input.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="quick-access">
    <div class="search-fields">
      <label for="quick-search">Search portfolio</label>
      <button
        v-if="query"
        type="button"
        class="portfolio-text-link"
        @click="clear"
      >
        Clear search
      </button>
      <input
        id="quick-search"
        ref="input"
        v-model="query"
        data-dialog-input
        class="portfolio-field"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="Boolean(options.length)"
        aria-controls="quick-results"
        :aria-activedescendant="selected ? optionId(selected.id) : undefined"
        autocomplete="off"
        spellcheck="false"
        @keydown="handleKeys"
      />
    </div>
    <p role="status" class="portfolio-meta query-status">
      {{
        options.length
          ? `${options.length} ${options.length === 1 ? 'result' : 'results'}`
          : 'No matching results'
      }}
    </p>
    <div
      v-show="options.length"
      id="quick-results"
      role="listbox"
      aria-label="Portfolio results"
    >
      <div
        v-for="group in groups"
        :key="group.label"
        role="group"
        :aria-label="group.label"
      >
        <p class="portfolio-meta group-label" aria-hidden="true">
          {{ group.label }}
        </p>
        <component
          :is="option.destination.kind === 'link' ? 'a' : 'div'"
          v-for="option in group.options"
          :id="optionId(option.id)"
          :key="option.id"
          role="option"
          :href="
            option.destination.kind === 'link'
              ? option.destination.href
              : undefined
          "
          tabindex="-1"
          :aria-selected="selected?.id === option.id"
          @mousedown.prevent
          @click="followOption($event, option)"
        >
          {{ option.label }}
        </component>
      </div>
    </div>
    <a ref="download" href="/resume.pdf" :download="resumeFilename" hidden
      >Download PDF</a
    >
  </div>
</template>

<style scoped>
.search-fields {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  font-size: 0.875rem;
  font-weight: 575;
}
.search-fields label {
  min-height: var(--portfolio-target-size);
  display: flex;
  align-items: center;
}
.search-fields input {
  grid-column: 1 / -1;
}
.query-status {
  margin-block: 0.65rem;
}
.group-label {
  padding: 0.45rem 0.6rem 0.1rem;
}
[role='option'] {
  display: flex;
  align-items: center;
  min-height: var(--portfolio-target-size);
  border: 1px solid transparent;
  border-radius: var(--portfolio-button-radius);
  padding: 0.3rem 0.6rem;
  cursor: pointer;
}
[role='option']:is([aria-selected='true'], :hover) {
  border-color: var(--portfolio-accent);
  background: var(--portfolio-secondary);
}
@media (forced-colors: active) {
  [role='option'][aria-selected='true'] {
    border-color: Highlight;
  }
}
</style>
