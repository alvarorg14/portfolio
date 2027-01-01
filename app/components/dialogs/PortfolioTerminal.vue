<script setup lang="ts">
import resume from '#build/resume'
import catalog from '#build/catalog'
import {
  commandLimit,
  historyLimit,
  parseCommand,
  terminalOutput,
  transcriptLimit,
  type TerminalBlock,
} from '#shared/content/terminal'
import { primaryActivation } from '#shared/content/interactions'

const { dismiss, navigate, recall } = usePortfolioInteractions()
const input = useTemplateRef('input')
const output = useTemplateRef('output')
const command = ref('')
const entries = ref<{ id: number; input: string; blocks: TerminalBlock[] }[]>(
  [],
)
const announcement = ref('')
let counter = 0
let cursor: number | undefined
let draft = ''
const composing = ref(false)

async function run(value: string) {
  const parsed = parseCommand(value)
  if (parsed.kind === 'empty') return
  if (value.length <= commandLimit)
    recall.value = [...recall.value, value].slice(-historyLimit)
  cursor = undefined
  draft = ''
  command.value = ''
  if (parsed.kind === 'exit') {
    dismiss()
    return
  }
  announcement.value = ''
  if (parsed.kind === 'clear') {
    entries.value = []
  } else {
    const blocks = terminalOutput(parsed, resume, catalog.cards)
    entries.value = [
      ...entries.value,
      {
        id: counter++,
        input:
          value.length <= commandLimit
            ? value
            : 'Input exceeded the length limit',
        blocks,
      },
    ].slice(-transcriptLimit)
    await nextTick()
    announcement.value = blocks
      .map((block) =>
        block.kind === 'list'
          ? block.items
              .map(({ text, link }) =>
                [link?.label, text].filter(Boolean).join(' · '),
              )
              .join('. ')
          : block.text,
      )
      .join('. ')
    if (output.value) output.value.scrollTop = output.value.scrollHeight
  }
  input.value?.focus({ preventScroll: true })
}

function submit() {
  if (!composing.value) void run(command.value)
}

function recallCommand(event: KeyboardEvent) {
  if (
    event.isComposing ||
    composing.value ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !['ArrowUp', 'ArrowDown'].includes(event.key) ||
    !recall.value.length
  )
    return
  if (cursor === undefined) {
    if (event.key === 'ArrowDown') return
    draft = command.value
    cursor = recall.value.length
  }
  event.preventDefault()
  const offset = event.key === 'ArrowUp' ? -1 : 1
  cursor = Math.max(0, Math.min(recall.value.length, cursor + offset))
  command.value = recall.value[cursor] ?? draft
}

function follow(event: MouseEvent, href: string) {
  if (!href.startsWith('/') || !primaryActivation(event)) return
  event.preventDefault()
  void navigate(href)
}
</script>

<template>
  <div class="terminal">
    <p>
      Explore my portfolio locally. Type <code>help</code> or try an example.
    </p>
    <button
      class="portfolio-text-link terminal-example"
      type="button"
      @click="run('kubectl get projects')"
    >
      Try kubectl get projects
    </button>
    <div
      v-if="entries.length"
      ref="output"
      class="terminal-output"
      role="region"
      aria-label="Command transcript"
      tabindex="0"
    >
      <div v-for="entry in entries" :key="entry.id" class="terminal-entry">
        <p class="terminal-prompt">$ {{ entry.input }}</p>
        <template v-for="(block, index) in entry.blocks" :key="index">
          <ul v-if="block.kind === 'list'">
            <li v-for="(item, position) in block.items" :key="position">
              <a
                v-if="item.link"
                :href="item.link.href"
                @click="follow($event, item.link.href)"
                >{{ item.link.label }}</a
              >
              {{ item.link && item.text ? ' · ' : '' }}{{ item.text }}
            </li>
          </ul>
          <pre v-else-if="block.kind === 'pre'">{{ block.text }}</pre>
          <p v-else>{{ block.text }}</p>
        </template>
      </div>
    </div>
    <p role="status" class="sr-only">{{ announcement }}</p>
    <form class="terminal-form" @submit.prevent="submit">
      <label for="terminal-command" class="sr-only">Terminal command</label>
      <input
        id="terminal-command"
        ref="input"
        v-model="command"
        data-dialog-input
        class="portfolio-field"
        placeholder="help"
        autocomplete="off"
        autocapitalize="off"
        enterkeyhint="send"
        spellcheck="false"
        @keydown="recallCommand"
        @compositionstart="composing = true"
        @compositionend="composing = false"
      />
      <button
        class="portfolio-button portfolio-button--secondary"
        type="submit"
      >
        Run
      </button>
    </form>
  </div>
</template>

<style scoped>
.terminal {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}
.terminal p,
.terminal-output {
  color: var(--portfolio-muted);
}
.terminal-example {
  text-align: start;
}
.terminal-output {
  max-height: min(calc(var(--dialog-visible-height, 100dvh) * 0.35), 18rem);
  margin-block-end: 0.75rem;
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--portfolio-divider);
  border-radius: var(--portfolio-button-radius);
  padding: 0.7rem;
  background: var(--portfolio-page);
}
.terminal-output a {
  color: var(--portfolio-accent);
  text-decoration: underline;
}
.terminal-output pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.terminal-output .terminal-prompt {
  color: var(--portfolio-accent);
}
.terminal-entry + .terminal-entry {
  margin-block-start: 0.8rem;
}
.terminal-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
}
</style>
