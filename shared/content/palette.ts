import { normalizeSearch } from './catalog.ts'
import type { Theme } from './interactions.ts'
import type {
  BackgroundLinks,
  CertificationLink,
  ProjectCard,
} from './views.ts'
import {
  aboutPath,
  certificationCatalogPath,
  educationCatalogPath,
  experienceCatalogPath,
  journeyPath,
} from './paths.ts'

type Destination =
  { kind: 'link'; href: string } | { kind: 'theme' | 'terminal' | 'download' }

export type PaletteOption = {
  id: string
  label: string
  aliases?: readonly string[]
  slug?: string
  destination: Destination
}

type Group = { label: string; options: PaletteOption[] }

const common = new Set([
  'resume',
  'catalog',
  'experience',
  'terminal',
  'home',
  'download',
  'theme',
])
const contributionSection = ['open-source', 'Open source'] as const
const sections: readonly (readonly [string, string])[] = [
  ['home', 'Home'],
  ['projects', 'Featured projects'],
  ['contact', 'Contact'],
] as const

export function paletteIndex(
  cards: readonly ProjectCard[],
  displayName: string,
  theme: Theme,
  hasContributions: boolean,
  certifications: readonly CertificationLink[],
  background: BackgroundLinks,
): Group[] {
  const sectionEntries = hasContributions
    ? sections.toSpliced(2, 0, contributionSection)
    : sections
  return [
    {
      label: 'Actions',
      options: [
        {
          id: 'resume',
          label: 'Open full résumé',
          aliases: ['Résumé', 'CV'],
          destination: { kind: 'link', href: '/resume/' },
        },
        {
          id: 'catalog',
          label: 'Open project catalog',
          aliases: ['All projects'],
          destination: { kind: 'link', href: '/projects/' },
        },
        {
          id: 'experience',
          label: 'Professional experience',
          aliases: ['Experience', 'Career'],
          destination: { kind: 'link', href: experienceCatalogPath },
        },
        {
          id: 'education',
          label: 'Education',
          destination: { kind: 'link', href: educationCatalogPath },
        },
        {
          id: 'about',
          label: 'About me',
          aliases: ['About', 'Bio', 'Biography', 'My story'],
          destination: { kind: 'link', href: aboutPath },
        },
        {
          id: 'terminal',
          label: 'Open terminal',
          aliases: ['Terminal', 'Shell'],
          destination: { kind: 'terminal' },
        },
        {
          id: 'certifications',
          label: 'Certifications',
          destination: { kind: 'link', href: certificationCatalogPath },
        },
        {
          id: 'kubestronaut',
          label: 'Journey to Kubestronaut',
          aliases: ['Kubestronaut'],
          destination: { kind: 'link', href: journeyPath },
        },
        {
          id: 'download',
          label: 'Download PDF',
          aliases: ['Résumé PDF'],
          destination: { kind: 'download' },
        },
        {
          id: 'theme',
          label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
          aliases: ['Theme'],
          destination: { kind: 'theme' },
        },
      ],
    },
    {
      label: 'Sections',
      options: sectionEntries.map(([id, label]) => ({
        id,
        label,
        aliases: id === 'home' ? [displayName] : [],
        destination: { kind: 'link', href: `/#${id}` },
      })),
    },
    {
      label: 'Projects',
      options: cards.map(({ slug, title, summary, technologies, path }) => ({
        id: `project-${slug}`,
        label: title,
        slug,
        aliases: [summary, ...technologies],
        destination: { kind: 'link', href: path },
      })),
    },
    {
      label: 'Roles',
      options: background.roles.map(({ id, title, employer, path }) => ({
        id: `role-${id}`,
        label: `${title} · ${employer}`,
        aliases: [title, employer],
        destination: { kind: 'link', href: path },
      })),
    },
    {
      label: 'Degrees',
      options: background.degrees.map(({ id, title, issuer, path }) => ({
        id: `degree-${id}`,
        label: `${title} · ${issuer}`,
        aliases: [title, issuer, ...(id === 'devops-masters' ? ['UNIR'] : [])],
        destination: { kind: 'link', href: path },
      })),
    },
    {
      label: 'Earned certifications',
      options: certifications.map(({ id, title, code, path }) => ({
        id: `certification-${id}`,
        label: title,
        aliases: [code, 'Certifications'],
        destination: { kind: 'link', href: path },
      })),
    },
  ]
}

function rank(option: PaletteOption, term: string) {
  const names = [option.label, option.slug ?? ''].map(normalizeSearch)
  const aliases = (option.aliases ?? []).map(normalizeSearch)
  if (names.includes(term)) return 0
  if (aliases.includes(term) || names.some((name) => name.startsWith(term)))
    return 1
  if (aliases.some((alias) => alias.startsWith(term))) return 2
  if ([...names, ...aliases].some((value) => value.includes(term))) return 3
  return Infinity
}

export function searchPalette(
  groups: readonly Group[],
  query: string,
): Group[] {
  const term = normalizeSearch(query)
  const seen = new Set<string>()
  return groups
    .map(({ label, options }) => {
      const matches = term
        ? options
            .map((option) => ({ option, rank: rank(option, term) }))
            .filter((entry) => Number.isFinite(entry.rank))
            .sort((a, b) => a.rank - b.rank)
            .map(({ option }) => option)
        : options.filter(({ id }) => common.has(id))
      return {
        label,
        options: matches.filter(({ id }) => {
          if (seen.has(id)) return false
          seen.add(id)
          return true
        }),
      }
    })
    .filter(({ options }) => options.length)
}
