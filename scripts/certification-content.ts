import { SaxesParser } from 'saxes'
import { certificationPath } from '../shared/content/paths.ts'
import { journeySchema, type Certification } from '../shared/content/schema.ts'
import type { JourneyData } from '../shared/content/certifications.ts'

export function resolveJourney(
  input: unknown,
  awards: readonly Certification[],
  asOfDate: string,
): JourneyData {
  const journey = journeySchema.parse(input)
  const byId = new Map(awards.map((award) => [award.id, award]))
  for (const { id, issued } of awards) {
    if (issued > asOfDate.slice(0, issued.length)) {
      throw new Error(
        `certifications.${id}.issued: Award date is in the future.`,
      )
    }
  }
  const milestones = journey.milestones.map(
    ({ id, focus, title, programUrl }) => {
      const award = byId.get(id)
      if (award && (title || programUrl))
        throw new Error(
          `kubestronaut.milestones.${id}: Use the earned record's title and programUrl.`,
        )
      if (award)
        return {
          id,
          focus,
          title: award.title,
          code: award.code,
          programUrl: award.programUrl,
        }
      if (!title || !programUrl)
        throw new Error(
          `kubestronaut.milestones.${id}: Supply title and programUrl for an unearned milestone.`,
        )
      return { id, focus, title, code: id.toUpperCase(), programUrl }
    },
  )
  const codes = new Set(awards.map(({ code }) => code))
  for (const { id, code } of milestones) {
    if (byId.has(id)) continue
    if (codes.has(code))
      throw new Error(
        `kubestronaut.milestones.${id}: Duplicate certification code ${code}.`,
      )
    codes.add(code)
  }
  return {
    ...journey,
    milestones,
    awards: awards.map(({ id, issued, validFrom, validThrough }) => ({
      id,
      issued,
      validFrom,
      validThrough,
    })),
  }
}

export function certificationTargets(award: Certification) {
  return [
    certificationPath(award.id),
    new Set([
      'home',
      'main-content',
      ...(award.topics?.length ? ['topics'] : []),
      ...(award.application ? ['application'] : []),
      ...(award.preparation ? ['preparation'] : []),
      ...(award.projectSlugs?.length ? ['related-projects'] : []),
    ]),
  ] as const
}

// Program marks are static vector artwork. Allow only local geometry and paint.
export function validateCertificationMark(source: string, asset: string) {
  const parser = new SaxesParser({ xmlns: true })
  const namespace = 'http://www.w3.org/2000/svg'
  const shapes = new Set([
    'g',
    'path',
    'rect',
    'circle',
    'ellipse',
    'line',
    'polygon',
    'polyline',
  ])
  const numeric = /^[\d.,+\sEe-]+$/
  const paint = /^(?:none|#[a-f\d]{3,8})$/i
  const geometry = new Set([
    'viewBox',
    'width',
    'height',
    'x',
    'y',
    'x1',
    'x2',
    'y1',
    'y2',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'points',
    'stroke-width',
    'opacity',
    'fill-opacity',
    'stroke-opacity',
  ])
  const reject = () => {
    throw new Error(`Unsafe certification mark: ${asset}`)
  }
  let depth = 0
  parser.on('doctype', reject)
  parser.on('processinginstruction', reject)
  parser.on('cdata', reject)
  parser.on('text', (value) => {
    if (value.trim()) reject()
  })
  parser.on('opentag', (tag) => {
    if (
      tag.uri !== namespace ||
      (depth === 0 ? tag.local !== 'svg' : !shapes.has(tag.local))
    )
      reject()
    depth++
    for (const { name, value } of Object.values(tag.attributes)) {
      if (name === 'xmlns' && value === namespace) continue
      if (name === 'role' && value === 'img') continue
      if ((name === 'fill' || name === 'stroke') && paint.test(value)) continue
      if (geometry.has(name) && numeric.test(value)) continue
      if (name === 'd' && /^[a-z\d.,+\s-]+$/i.test(value)) continue
      if (
        (name === 'fill-rule' || name === 'clip-rule') &&
        /^(?:evenodd|nonzero)$/.test(value)
      )
        continue
      if (
        name === 'transform' &&
        /^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\([\d.,+\sEe-]+\)\s*)+$/.test(
          value,
        )
      )
        continue
      reject()
    }
  })
  parser.on('closetag', () => {
    depth--
  })
  parser.on('error', reject)
  parser.write(source).close()
}
