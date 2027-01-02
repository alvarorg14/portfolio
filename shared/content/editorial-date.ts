const formatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function displayDate(date: string) {
  return date.length === 4
    ? date
    : formatter.format(new Date(`${date}-01T00:00:00Z`))
}

export function displayPeriod(start: string, end: string | null) {
  const first = displayDate(start)
  return start === end
    ? first
    : `${first} – ${end === null ? 'Present' : displayDate(end)}`
}

// A year-only date can be anywhere within that year.
export function orderedDates({
  start,
  end,
}: {
  start: string
  end: string | null
}) {
  if (end === null) return true
  const earliestStart = start.length === 4 ? `${start}-01` : start
  const latestEnd = end.length === 4 ? `${end}-12` : end
  return earliestStart <= latestEnd
}
