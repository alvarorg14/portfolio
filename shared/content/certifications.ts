import type { Certification, Journey } from './schema.ts'
import { certificationPath } from './paths.ts'

export type JourneyAward = Pick<
  Certification,
  'id' | 'issued' | 'validFrom' | 'validThrough'
>

export type ResolvedMilestone = {
  id: string
  code: string
  title: string
  programUrl: string
  focus: string
}

export type JourneyData = Omit<Journey, 'milestones'> & {
  milestones: ResolvedMilestone[]
  awards: JourneyAward[]
}

export function utcDay(now: Date) {
  return now.toISOString().slice(0, 10)
}

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function displayCalendarDate(date: string) {
  return dayFormatter.format(new Date(date + 'T00:00:00Z'))
}

export function dayBefore(date: string) {
  const day = new Date(date + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() - 1)
  return utcDay(day)
}

export type CredentialValidity =
  'unearned' | 'expired' | 'pending' | 'active' | 'unknown'

export function credentialValidity(
  award: JourneyAward,
  asOfDate: string,
): CredentialValidity {
  if (award.issued > asOfDate.slice(0, award.issued.length)) return 'unearned'
  if (award.validThrough && asOfDate > award.validThrough) return 'expired'
  if (award.validFrom && asOfDate < award.validFrom) return 'pending'
  if (award.validFrom && award.validThrough) return 'active'
  return 'unknown'
}

export const validityLabels = {
  unearned: 'Planned',
  expired: 'Expired · Renewal needed',
  pending: 'Validity starts later',
  active: 'Active',
  unknown: 'Validity not confirmed',
} satisfies Record<ReturnType<typeof credentialValidity>, string>

export type JourneyNode = ResolvedMilestone & {
  state: 'earned' | 'studying' | 'planned'
  validity?: Exclude<CredentialValidity, 'unearned'>
  path?: ReturnType<typeof certificationPath>
}

export function selectJourney(
  awards: readonly JourneyAward[],
  journey: JourneyData,
  asOfDate: string,
) {
  const { requirements, milestones } = journey
  const currentIndex = requirements.findLastIndex(
    ({ effectiveFrom }) => !effectiveFrom || effectiveFrom <= asOfDate,
  )
  const { ids } = requirements[currentIndex]!
  const validity = new Map(
    awards.map((award) => [award.id, credentialValidity(award, asOfDate)]),
  )
  const { studyFocus } = journey
  const focusValidity = studyFocus && validity.get(studyFocus)
  const focus =
    studyFocus && (!focusValidity || focusValidity === 'unearned')
      ? milestones.find(({ id }) => id === studyFocus)
      : undefined

  function node(milestone: ResolvedMilestone): JourneyNode {
    const status = validity.get(milestone.id)
    const earned = status && status !== 'unearned'
    return {
      ...milestone,
      state: earned
        ? 'earned'
        : milestone.id === focus?.id
          ? 'studying'
          : 'planned',
      validity: earned ? status : undefined,
      path: earned ? certificationPath(milestone.id) : undefined,
    }
  }

  const required = milestones.filter(({ id }) => ids.includes(id)).map(node)
  const next = requirements[currentIndex + 1]
  const upcoming = next
    ? milestones
        .filter(({ id }) => next.ids.includes(id) && !ids.includes(id))
        .map(node)
    : []
  return {
    required,
    upcoming,
    upcomingDate: next?.effectiveFrom,
    earned: required.filter(({ state }) => state === 'earned').length,
    confirmedActive: required.filter(({ validity }) => validity === 'active')
      .length,
    focus,
    validity,
  }
}

export function certificationTitleWithoutCode({
  title,
  code,
}: Pick<Certification, 'title' | 'code'>) {
  const suffix = ` (${code})`
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title
}
