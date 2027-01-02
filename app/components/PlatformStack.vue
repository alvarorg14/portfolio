<script setup lang="ts">
import layers from '#build/layer-labels'
import geometry from '#build/stack-geometry'
import type { LayerMarker } from '#shared/content/schema'

const { ready, overlay, anchorRevision, show } = usePortfolioInteractions()
const stack = useTemplateRef('stack')
const previewNotes = useTemplateRef('preview-notes')
const id = useId()
const hovered = ref<LayerMarker>()
const focused = ref<LayerMarker>()
const dismissedHover = ref<LayerMarker>()
const dismissedFocus = ref<LayerMarker>()

// Endpoints align with the title columns in the desktop layout.
const leaders = [
  { marker: 'l3', x: 445, y: 80, line: 'M445 80l32-33h17' },
  { marker: 'l2', x: 171, y: 205, line: 'M171 205l-20-33h-10' },
  { marker: 'l1', x: 507, y: 311, line: 'M507 311l12-39h9' },
  { marker: 'l0', x: 171, y: 433, line: 'M171 433l-20 45h-10' },
] as const

const active = computed(() =>
  overlay.value ? undefined : (hovered.value ?? focused.value),
)
const activeIndex = computed(() =>
  geometry.plates.findIndex(({ marker }) => marker === active.value),
)
const activePlate = computed(() => geometry.plates[activeIndex.value])
const preview = computed(() => {
  const marker = active.value
  const dismissed = hovered.value ? dismissedHover.value : dismissedFocus.value
  return marker === dismissed ? undefined : marker
})

function activatePlate(marker: LayerMarker) {
  stack.value
    ?.querySelector<HTMLButtonElement>(`button[data-layer="${marker}"]`)
    ?.click()
}

function openLayer(layer: (typeof layers)[number], event: MouseEvent) {
  show(
    {
      kind: 'layer',
      marker: layer.marker,
      title: `${layer.marker.toUpperCase()} ${layer.title}`,
    },
    event.currentTarget as HTMLButtonElement,
  )
}

function setHovered(marker?: LayerMarker) {
  if (marker === hovered.value) return
  hovered.value = marker
  dismissedHover.value = undefined
}

function trackPointer(event: PointerEvent) {
  if (overlay.value || !ready.value || event.pointerType === 'touch') return
  const target = event.target as Element
  const trigger = target.closest<HTMLElement>('[data-layer]')
  const leader = target.closest<SVGElement>('[data-leader]')
  const marker =
    trigger?.getAttribute('data-layer') ?? leader?.getAttribute('data-leader')
  const layer = layers.find((layer) => layer.marker === marker)
  if (layer) {
    setHovered(layer.marker)
    return
  }

  // The preview stays hoverable while remaining transparent to clicks.
  const note = previewNotes.value?.[0]?.getBoundingClientRect()
  if (
    note?.width &&
    event.clientX >= note.left &&
    event.clientX <= note.right &&
    event.clientY >= note.top - 4 &&
    event.clientY <= note.bottom + 4
  ) {
    setHovered(preview.value)
    return
  }
  setHovered()
}

function clearFocus() {
  focused.value = undefined
  if (!overlay.value) dismissedFocus.value = undefined
}

function dismissPreview(event: KeyboardEvent) {
  if (
    event.key !== 'Escape' ||
    !previewNotes.value?.[0]?.getClientRects().length
  )
    return
  dismissedHover.value = hovered.value
  dismissedFocus.value = focused.value
  event.preventDefault()
}

watch(
  overlay,
  (selection) => {
    if (!selection) return
    dismissedFocus.value =
      selection.kind === 'layer' ? selection.marker : focused.value
    setHovered()
    focused.value = undefined
  },
  { flush: 'sync' },
)
watch(anchorRevision, () => {
  setHovered()
  clearFocus()
})
onMounted(() => window.addEventListener('keydown', dismissPreview))
onBeforeUnmount(() => window.removeEventListener('keydown', dismissPreview))
</script>

<template>
  <div
    ref="stack"
    class="platform-stack"
    :data-active="active"
    @pointermove="trackPointer"
    @pointerleave="setHovered()"
  >
    <div class="stack-viewport">
      <div class="stack-art">
        <img
          src="/images/platform-stack.svg"
          alt="Four blue isometric server plates stacked from developer tools to physical and cloud hardware."
          fetchpriority="high"
          :width="geometry.width"
          :height="geometry.height"
        />
        <svg
          class="stack-leaders"
          :viewBox="geometry.viewBox"
          aria-hidden="true"
        >
          <g v-for="{ marker, x, y, line } in leaders" :key="marker">
            <path :d="line" class="leader-trace" />
            <circle :cx="x" :cy="y" r="5.5" class="leader-halo" />
            <circle :cx="x" :cy="y" r="2.4" class="leader-dot" />
            <path
              v-if="ready"
              :d="line"
              class="leader-hover"
              :data-leader="marker"
            />
          </g>
        </svg>
        <svg
          v-if="ready"
          class="stack-hit-areas"
          :viewBox="geometry.viewBox"
          aria-hidden="true"
        >
          <path
            v-for="{ marker, transform, d } in geometry.plates"
            :key="marker"
            class="plate-hit"
            :data-layer="marker"
            :transform="transform"
            :d="d"
            @click="activatePlate(marker)"
          />
          <template v-if="activePlate">
            <defs>
              <mask
                :id="`${id}-visible-plate`"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                :width="geometry.width"
                :height="geometry.height"
              >
                <rect
                  :width="geometry.width"
                  :height="geometry.height"
                  fill="white"
                />
                <path
                  v-for="{ marker, transform, d } in geometry.plates.slice(
                    activeIndex + 1,
                  )"
                  :key="marker"
                  :transform="transform"
                  :d="d"
                  fill="black"
                />
              </mask>
            </defs>
            <g :mask="`url(#${id}-visible-plate)`">
              <path
                class="plate-outline"
                :transform="activePlate.transform"
                :d="activePlate.d"
              />
            </g>
          </template>
        </svg>
      </div>
    </div>

    <div class="stack-labels">
      <div
        v-for="layer in layers"
        :key="layer.marker"
        class="stack-label"
        :data-label="layer.marker"
      >
        <component
          :is="ready ? 'button' : 'span'"
          :type="ready ? 'button' : undefined"
          :aria-haspopup="ready ? 'dialog' : undefined"
          :aria-label="
            ready && layer.shortTitle
              ? `${layer.marker.toUpperCase()} ${layer.title}`
              : undefined
          "
          :aria-describedby="
            preview === layer.marker ? `${id}-tools-${layer.marker}` : undefined
          "
          :data-layer="layer.marker"
          :data-highlighted="active === layer.marker || undefined"
          class="stack-callout"
          @focus="focused = layer.marker"
          @blur="clearFocus"
          @click="ready && openLayer(layer, $event)"
        >
          <span class="stack-level">{{ layer.marker.toUpperCase() }}</span>{{
            ' '
          }}
          <span class="stack-title">{{ layer.shortTitle ?? layer.title }}</span>
        </component>
        <p
          v-if="preview === layer.marker"
          :id="`${id}-tools-${layer.marker}`"
          ref="preview-notes"
          class="stack-preview portfolio-meta"
          role="tooltip"
        >
          {{ layer.technologies.join(' · ') }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.platform-stack {
  position: relative;
  width: 116%;
  margin: clamp(-3rem, -3.4vw, -2rem) 0;
  margin-inline-start: -7%;
  container: stack / inline-size;
  isolation: isolate;
}

.platform-stack::before {
  position: absolute;
  z-index: -1;
  inset: 3% 0 0;
  background:
    radial-gradient(circle, var(--portfolio-dot) 0.8px, transparent 1px) 50%
      50% / 23px 23px,
    radial-gradient(ellipse at 50% 47%, var(--portfolio-glow), transparent 66%);
  mask-image: radial-gradient(ellipse, black 24%, transparent 74%);
  pointer-events: none;
  content: '';
}

.stack-art {
  position: relative;
}

.stack-art img {
  display: block;
  width: 100%;
  height: auto;
}

.stack-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.stack-label {
  position: absolute;
  transform: translateY(-50%);
}

.stack-label[data-label='l3'] {
  inset: 8.7% 0 auto 75.5%;
}

.stack-label[data-label='l2'] {
  inset: 31.85% 79% auto 0;
}

.stack-label[data-label='l1'] {
  inset: 50.37% -1.5% auto 80.6%;
}

.stack-label[data-label='l0'] {
  inset: 88.52% 79% auto 0;
}

.stack-callout {
  display: inline-flex;
  min-height: var(--portfolio-target-size);
  align-items: center;
  gap: 0.42rem;
  padding-inline: 0.2rem;
  border-radius: 0.25rem;
  color: var(--portfolio-text);
  font-size: clamp(0.8125rem, 1.08vw, 0.9375rem);
  font-weight: 630;
  line-height: 1.15;
  text-align: start;
  text-shadow: 0 0 4px var(--portfolio-page);
}

.stack-callout:is(button) {
  pointer-events: auto;
  cursor: pointer;
}

.stack-level {
  color: var(--portfolio-accent);
  font-family: var(--font-mono);
}

.stack-title {
  text-wrap: balance;
}

.stack-preview {
  position: absolute;
  z-index: 1;
  inset: calc(100% + 0.125rem) auto auto 0;
  width: max-content;
  max-width: min(100%, 10rem);
  padding: 0.35rem 0.45rem;
  border: 1px solid var(--portfolio-outline);
  border-radius: 0.4rem;
  background: var(--portfolio-surface);
  color: var(--portfolio-muted);
  font-size: 0.75rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.stack-label:is([data-label='l2'], [data-label='l0']) {
  text-align: end;
}

.stack-label:is([data-label='l2'], [data-label='l0']) .stack-preview {
  inset-inline: auto 0;
}

.stack-label[data-label='l0'] .stack-preview {
  inset-block: auto calc(100% + 0.125rem);
}

.stack-leaders,
.stack-hit-areas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.leader-trace {
  fill: none;
  stroke: var(--portfolio-stack-leader);
  stroke-width: 1.3;
  stroke-linejoin: round;
}

.leader-halo {
  fill: var(--portfolio-stack-leader);
  opacity: 0.22;
}

.leader-dot {
  fill: var(--portfolio-stack-leader);
}

.leader-hover {
  fill: none;
  stroke: transparent;
  stroke-width: 18;
  stroke-linecap: round;
  pointer-events: stroke;
}

.plate-hit {
  fill: transparent;
  pointer-events: fill;
  cursor: pointer;
}

.plate-outline {
  fill: none;
  stroke: var(--portfolio-stack-outline);
  stroke-width: 2;
}

.stack-callout[data-highlighted] .stack-title {
  color: var(--portfolio-accent);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

@media (forced-colors: active) {
  .plate-outline {
    forced-color-adjust: none;
    stroke: Highlight;
  }

  .stack-callout {
    text-shadow: none;
  }
}

@media (width <= 1080px) {
  .platform-stack {
    width: 100%;
    margin-inline-start: 0;
  }
}

@container stack (width > 32rem) {
  .stack-callout[data-layer='l1'] {
    background: var(--portfolio-page);
  }
}

@container stack (width <= 32rem) {
  .stack-leaders,
  .stack-preview {
    display: none;
  }

  .stack-art {
    margin-block-end: -1.25rem;
  }

  .stack-labels {
    position: static;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.125rem 0.5rem;
  }

  .stack-label:is([data-label]) {
    position: static;
    transform: none;
    text-align: start;
  }

  .stack-callout {
    width: 100%;
    min-height: var(--portfolio-target-size);
    padding-inline: 0.35rem;
  }

  .stack-title {
    overflow-wrap: anywhere;
  }
}

@media (width <= 780px) {
  .platform-stack {
    width: min(100%, 32rem);
    margin: -2rem auto 0;
  }

  .stack-viewport {
    display: grid;
    overflow: clip;
  }

  .stack-art {
    margin-block: -0.5rem -1.625rem;
  }

  .stack-labels {
    max-width: 24rem;
    margin-inline: auto;
  }
}

@container stack (width < 17rem) {
  .stack-labels {
    grid-template-columns: 1fr;
  }
}
</style>
