import type { ProjectCard } from './views.ts'

export function normalizeSearch(value: string) {
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
}

export function technologyKey(label: string) {
  return normalizeSearch(label)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function technologyOptions(cards: readonly ProjectCard[]) {
  const options = new Map<string, string>()
  for (const card of cards) {
    for (const label of card.technologies) {
      options.set(technologyKey(label), label)
    }
  }
  return [...options]
    .map(([value, label]) => ({ value, label }))
    .toSorted((a, b) => a.label.localeCompare(b.label, 'en'))
}

export function catalogFilters(
  query: Record<string, unknown>,
  known: ReadonlySet<string>,
) {
  const q = typeof query.q === 'string' ? query.q.trim() : ''
  const key = typeof query.tech === 'string' ? technologyKey(query.tech) : ''
  return { q, tech: known.has(key) ? key : '' }
}

export function catalogQuery({ q, tech }: ReturnType<typeof catalogFilters>) {
  return { ...(q && { q }), ...(tech && { tech }) }
}

export function filterProjects(
  cards: readonly ProjectCard[],
  { q, tech }: ReturnType<typeof catalogFilters>,
) {
  const term = normalizeSearch(q)
  return cards.filter(
    ({ title, summary, technologies }) =>
      (!term ||
        [title, summary, ...technologies].some((value) =>
          normalizeSearch(value).includes(term),
        )) &&
      (!tech || technologies.some((label) => technologyKey(label) === tech)),
  )
}
