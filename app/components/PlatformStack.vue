<script setup lang="ts">
import layers from '#build/layer-labels'
import type { LayerMarker } from '#shared/content/schema'

const { ready, show } = usePortfolioInteractions()
const stack = useTemplateRef('stack')
const hovered = ref<LayerMarker>()
const focused = ref<LayerMarker>()
const plates = [
  { marker: 'l2', transform: 'translate(330 341) scale(1.08)' },
  { marker: 'l1', transform: 'translate(330 242) scale(0.98)' },
  { marker: 'l0', transform: 'translate(330 141) scale(0.86)' },
] as const
// These outlines follow the deck and front edge of the corresponding SVG groups.
const plate =
  'M-178 -9 L-16 -95 Q0 -103 16 -95 L178 -9 Q186 -5 186 0 V23 Q186 28 178 32 L16 118 Q0 126 -16 118 L-178 32 Q-186 28 -186 23 V0 Q-186 -5 -178 -9Z'

function activate(marker: LayerMarker) {
  stack.value
    ?.querySelector<HTMLButtonElement>(`button[data-layer="${marker}"]`)
    ?.click()
}
</script>

<template>
  <div ref="stack" class="platform-stack" :data-active="hovered || focused">
    <div class="stack-art">
      <img
        src="/images/platform-stack.svg"
        alt="Kubernetes, AI inference and compute, shown as three layers of a platform."
        fetchpriority="high"
        width="660"
        height="540"
      />
      <svg
        v-if="ready"
        class="stack-hit-areas"
        viewBox="0 0 660 540"
        aria-hidden="true"
      >
        <path
          v-for="{ marker, transform } in plates"
          :key="marker"
          :data-layer="marker"
          :transform="transform"
          :d="plate"
          @mouseenter="hovered = marker"
          @mouseleave="hovered = undefined"
          @click="activate(marker)"
        />
      </svg>
    </div>
    <div class="stack-labels portfolio-meta">
      <template v-for="{ title, marker } in layers" :key="marker">
        <button
          v-if="ready"
          type="button"
          aria-haspopup="dialog"
          :data-layer="marker"
          class="stack-callout"
          @mouseenter="hovered = marker"
          @mouseleave="hovered = undefined"
          @focus="focused = marker"
          @blur="focused = undefined"
          @click="
            show(
              { kind: 'layer', marker, title },
              $event.currentTarget as HTMLElement,
            )
          "
        >
          <span>{{ title }}</span>
        </button>
        <span
          v-else
          aria-hidden="true"
          :data-layer="marker"
          class="stack-callout"
          ><span>{{ title }}</span></span
        >
      </template>
    </div>
  </div>
</template>

<style scoped>
.platform-stack {
  position: relative;
  width: 116%;
  margin: clamp(-3rem, -3.4vw, -2rem) 0;
  margin-inline-start: -7%;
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

.stack-callout {
  position: absolute;
  transform: translateY(-50%);
  color: var(--portfolio-text);
  font-size: clamp(0.75rem, 1.1vw, 0.9375rem);
  line-height: 1;
  white-space: nowrap;
  text-shadow:
    -1px -1px 2px var(--portfolio-page),
    1px 1px 2px var(--portfolio-page);
}

.stack-callout[data-layer='l0'] {
  inset-inline-start: 77.4%;
  inset-block-start: 11.85%;
}

.stack-callout[data-layer='l2'] {
  inset-inline-start: 84.7%;
  inset-block-start: 51.3%;
}

@media (width > 900px) {
  .stack-callout[data-layer='l2'] > span {
    background: var(--portfolio-stack-label-background, transparent);
    border-radius: 0.15rem;
    box-shadow: 0 0 0 0.12rem
      var(--portfolio-stack-label-background, transparent);
  }
}

.stack-callout[data-layer='l1'] {
  inset-inline-start: 23.6%;
  inset-block-start: 35.9%;
  transform: translate(-100%, -50%);
}

.stack-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.stack-callout:is(button) {
  min-height: var(--portfolio-target-size);
  pointer-events: auto;
  cursor: pointer;
}
.stack-hit-areas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.stack-hit-areas path {
  fill: transparent;
  stroke: transparent;
  stroke-width: 2;
  pointer-events: fill;
  cursor: pointer;
}
.platform-stack[data-active='l0'] [data-layer='l0'],
.platform-stack[data-active='l1'] [data-layer='l1'],
.platform-stack[data-active='l2'] [data-layer='l2'] {
  color: var(--portfolio-accent);
  stroke: var(--portfolio-accent);
}
@media (forced-colors: active) {
  .stack-hit-areas {
    forced-color-adjust: none;
  }
  .platform-stack[data-active] .stack-hit-areas path {
    --portfolio-accent: Highlight;
  }
}

@media (max-width: 1080px) {
  .platform-stack {
    width: 108%;
    margin-inline-start: -4%;
  }
}

@media (max-width: 900px) {
  .platform-stack {
    width: 100%;
    margin-inline-start: 0;
  }

  .stack-labels {
    position: static;
    display: flex;
    min-height: var(--portfolio-target-size);
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 0.75rem;
    color: var(--portfolio-text);
  }

  .stack-callout {
    position: static;
    transform: none !important;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .stack-callout::before {
    width: 0.4rem;
    height: 0.4rem;
    border: 1px solid var(--portfolio-accent);
    border-radius: 50%;
    content: '';
  }
}

@media (max-width: 780px) {
  .platform-stack {
    width: min(94%, 34rem);
    margin: -2.3125rem auto 0;
  }
}
</style>
