import { normalizeSearch } from './catalog.ts'
import { displayDate, displayPeriod } from './editorial-date.ts'
import { aboutPath, journeyPath } from './paths.ts'
import type { ProjectCard, Resume } from './views.ts'

const simple = [
  'help',
  'whoami',
  'about',
  'contact',
  'experience',
  'education',
  'skills',
  'certifications',
  'projects',
  'clear',
  'exit',
] as const
const aliases = [
  'experience',
  'education',
  'certifications',
  'projects',
] as const
export const commandLimit = 256
export const historyLimit = 50
export const transcriptLimit = 100

type Command =
  | { kind: (typeof simple)[number] | 'empty' | 'yaml' }
  | { kind: 'filter' | 'describe'; value: string }
  | { kind: 'error'; message: string }

const unknown: Command = {
  kind: 'error',
  message: 'Unknown command. Type help.',
}
const usage = (form: string): Command => ({
  kind: 'error',
  message: `Usage: ${form}`,
})

export function parseCommand(raw: string): Command {
  if (raw.length > commandLimit)
    return {
      kind: 'error',
      message: `Commands are limited to ${commandLimit} characters.`,
    }
  const input = raw.trim().toLowerCase().replace(/\s+/gu, ' ')
  if (!input) return { kind: 'empty' }
  if (/[;&|<>`$\\]/u.test(input) || /[\r\n]/u.test(raw.trim())) return unknown
  for (const kind of simple) {
    if (input === kind) return { kind }
  }
  for (const kind of aliases) {
    if (input === `kubectl get ${kind}`) return { kind }
  }
  if (input === 'kubectl get skills -o yaml') return { kind: 'yaml' }
  if (input === 'projects --filter')
    return usage('projects --filter <technology>')
  if (input.startsWith('projects --filter ')) {
    const value = input.slice('projects --filter '.length)
    return /^(?!-)[\p{L}\p{N}+#.][\p{L}\p{N}+#./ -]*$/u.test(value) &&
      !value.includes(' -')
      ? { kind: 'filter', value }
      : unknown
  }
  if (input === 'kubectl describe project')
    return usage('kubectl describe project <slug>')
  if (input.startsWith('kubectl describe project ')) {
    const value = input.slice('kubectl describe project '.length)
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)
      ? { kind: 'describe', value }
      : unknown
  }
  if (input === 'kubectl' || input === 'kubectl get')
    return usage('kubectl get <projects|experience|education|certifications>')
  if (input === 'kubectl describe')
    return usage('kubectl describe project <slug>')
  if (input === 'kubectl get skills' || input === 'kubectl get skills -o')
    return usage('kubectl get skills -o yaml')
  return unknown
}

type Link = { label: string; href: string }
export type TerminalBlock =
  | { kind: 'text' | 'pre'; text: string }
  | { kind: 'list'; items: { text: string; link?: Link }[] }

const paragraph = (text: string): TerminalBlock => ({ kind: 'text', text })
const list = (items: { text: string; link?: Link }[]): TerminalBlock => ({
  kind: 'list',
  items,
})
const projectList = (cards: readonly ProjectCard[]) =>
  list(
    cards.map(({ title, path, slug }) => ({
      text: slug,
      link: { label: title, href: path },
    })),
  )

const help = [
  'help · whoami (about) · contact · experience · education · skills · certifications · projects',
  'kubectl get projects · kubectl get experience · kubectl get education · kubectl get certifications',
  'projects --filter kubernetes · projects --filter spring boot',
  'kubectl describe project <slug> · kubectl get skills -o yaml',
  'clear clears the transcript. exit closes the terminal. Use ↑ and ↓ to recall commands.',
]

export function terminalOutput(
  command: Command,
  resume: Resume,
  projects: readonly ProjectCard[],
): TerminalBlock[] {
  switch (command.kind) {
    case 'empty':
    case 'clear':
    case 'exit':
      return []
    case 'error':
      return [paragraph(command.message)]
    case 'help':
      return [list(help.map((text) => ({ text })))]
    case 'whoami':
    case 'about':
      return [
        paragraph(
          `${resume.profile.displayName} · ${resume.profile.headline.join(' · ')} · ${resume.profile.location}`,
        ),
        paragraph(
          `${resume.introduction} ${resume.currentRoleIntro} ${resume.currentEmployer}.`,
        ),
        list([
          { text: '', link: { label: 'Read my full story', href: aboutPath } },
        ]),
      ]
    case 'contact':
      return [
        list([
          {
            text: '',
            link: { label: 'LinkedIn', href: resume.profile.links.linkedin },
          },
          {
            text: '',
            link: { label: 'GitHub', href: resume.profile.links.github },
          },
          {
            text: '',
            link: { label: 'Portfolio', href: resume.profile.links.portfolio },
          },
        ]),
      ]
    case 'experience':
      return [
        list(
          resume.experience.map(({ title, employer, start, end, path }) => ({
            text: `${employer} · ${displayPeriod(start, end)}`,
            link: { label: title, href: path },
          })),
        ),
      ]
    case 'education':
      return [
        list(
          resume.education.map(({ title, issuer, start, end, path }) => ({
            text: `${issuer} · ${displayPeriod(start, end)}`,
            link: { label: title, href: path },
          })),
        ),
      ]
    case 'skills':
      return [
        list(
          resume.skills.map(({ label, technologies }) => ({
            text: `${label}: ${technologies.join(', ')}`,
          })),
        ),
      ]
    case 'certifications':
      return [
        list([
          ...resume.certifications.map(({ title, issuer, issued, path }) => ({
            text: `${issuer} · ${displayDate(issued)}`,
            link: { label: title, href: path },
          })),
          {
            text: '',
            link: { label: 'Journey to Kubestronaut', href: journeyPath },
          },
        ]),
      ]
    case 'projects':
      return [projectList(projects)]
    case 'filter': {
      const term = normalizeSearch(command.value)
      const matching = projects.filter(({ technologies }) =>
        technologies.some((tag) => normalizeSearch(tag) === term),
      )
      return matching.length
        ? [projectList(matching)]
        : [paragraph('No projects match that technology.')]
    }
    case 'describe': {
      const project = projects.find(({ slug }) => slug === command.value)
      if (!project)
        return [paragraph('Unknown project. Try kubectl get projects.')]
      return [
        projectList([project]),
        paragraph(project.summary),
        paragraph(project.technologies.join(', ')),
      ]
    }
    case 'yaml':
      return [
        {
          kind: 'pre',
          text: resume.skills
            .map(
              ({ label, technologies }) =>
                `${JSON.stringify(label)}:\n${technologies.map((tag) => `  - ${JSON.stringify(tag)}`).join('\n')}`,
            )
            .join('\n'),
        },
      ]
  }
}
