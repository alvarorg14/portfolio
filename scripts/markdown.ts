import { caseStudySchema, publicUrl } from '../shared/content/schema.ts'
import {
  articleSections,
  type ArticlePart,
  type ArticleSection,
  type CompiledStudy,
} from '../shared/content/views.ts'

const linkPattern = /\[([^\][<>]+)\]\(([^\s()<>]+)\)/g
const headings = [...articleSections.map(([, title]) => title), 'Evidence']

export function compileStudy(
  markdown: string,
  filename: string,
  targets: ReadonlyMap<string, ReadonlySet<string>>,
): CompiledStudy {
  const blocks = new Map<string, string[]>()
  let section = ''
  const fail = (message: string): never => {
    throw new Error(`${filename}${section ? ` (${section})` : ''}: ${message}`)
  }

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.startsWith('#')) {
      section = line.replace(/^## /, '')
      if (!headings.includes(section)) fail('Unknown heading.')
      if (blocks.has(section)) fail('Duplicate heading.')
      blocks.set(section, [])
    } else if (blocks.has(section)) {
      blocks.get(section)!.push(line)
    } else if (line) {
      fail('Begin with a case-study heading.')
    }
  }

  function parts(paragraph: string): ArticlePart[] {
    const result: ArticlePart[] = []
    let end = 0

    function plain(text: string) {
      if (/[<>[\]`]/.test(text))
        fail(
          'Use plain paragraphs and explicit links. HTML and embeds are forbidden.',
        )
      if (text) result.push({ text })
    }

    for (const match of paragraph.matchAll(linkPattern)) {
      plain(paragraph.slice(end, match.index))
      const [full] = match
      const label = match[1]!
      const href = match[2]!
      if (paragraph[match.index - 1] === '!')
        fail('Image embeds are forbidden.')
      const external = publicUrl.safeParse(href).success
      if (external && new URL(href).hostname === 'alvarorg.com') {
        fail('Use a root-relative link for this portfolio.')
      }
      if (!external) {
        const [path, anchor, extra] = href.split('#')
        const anchors = targets.get(path ?? '')
        if (
          !anchors ||
          extra !== undefined ||
          (anchor !== undefined && !anchors.has(anchor))
        ) {
          fail(`Unsafe or unknown link: ${href}`)
        }
      }
      result.push({ text: label.trim(), href })
      end = match.index + full.length
    }

    plain(paragraph.slice(end))
    return result
  }

  const prose: Partial<Record<ArticleSection, string>> = {}
  const sections: Partial<CompiledStudy['sections']> = {}

  for (const [key, title] of articleSections) {
    section = title
    const text = blocks.get(title)?.join('\n').trim()
    if (!text) fail('Missing or empty section.')
    const paragraphs = text!
      .split(/\n{2,}/)
      .map((value) => value.replace(/\n/g, ' '))
    if (paragraphs.some((value) => /^(?:[-*+] |\d+\. |>|~{3})/.test(value))) {
      fail('Use prose paragraphs in this section.')
    }
    sections[key] = paragraphs.map(parts)
    prose[key] = sections[key]
      .map((paragraph) => paragraph.map(({ text }) => text).join(''))
      .join('\n\n')
  }

  section = 'Evidence'
  const evidenceLines = blocks.get(section)?.filter(Boolean)
  if (!evidenceLines?.length) fail('Missing or empty section.')
  const evidence = evidenceLines!.map((line) => {
    if (!line.startsWith('- ')) fail('Use one linked source per list item.')
    const [item, extra] = parts(line.slice(2))
    if (extra || !item?.href || !publicUrl.safeParse(item.href).success) {
      fail('Each evidence item must be one descriptive public HTTPS link.')
    }
    return { label: item!.text, url: item!.href }
  })
  const study = caseStudySchema.safeParse({ ...prose, evidence })
  if (!study.success) fail(study.error.message)
  return {
    sections: sections as CompiledStudy['sections'],
    evidence: study.data!.evidence,
  }
}
