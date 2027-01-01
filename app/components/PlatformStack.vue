<script setup lang="ts">
// Label endpoints follow the corresponding data-open groups in the source SVG.
const layers = {
  l0: { label: 'Kubernetes', x: '77.4%', y: '11.85%' },
  l1: { label: 'AI inference', x: '23.6%', y: '35.9%' },
  l2: { label: 'Compute', x: '84.7%', y: '51.3%' },
}
</script>

<template>
  <div
    class="platform-stack"
    role="img"
    aria-label="Kubernetes, AI inference and compute, shown as three layers of a platform."
  >
    <div class="stack-art" aria-hidden="true">
      <img src="/images/platform-stack.svg" alt="" width="660" height="540" />
      <span
        v-for="({ label, x, y }, id) in layers"
        :key="id"
        :data-layer="id"
        class="stack-callout portfolio-meta"
        :style="{ insetInlineStart: x, insetBlockStart: y }"
        >{{ label }}</span
      >
    </div>
    <ul class="stack-legend portfolio-meta" aria-hidden="true">
      <li v-for="({ label }, id) in layers" :key="id" :data-layer="id">
        {{ label }}
      </li>
    </ul>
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

.stack-callout[data-layer='l1'] {
  transform: translate(-100%, -50%);
}

.stack-legend {
  display: none;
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

  .stack-callout {
    display: none;
  }

  .stack-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem 1rem;
    color: var(--portfolio-text);
  }

  .stack-legend li {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .stack-legend li::before {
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
