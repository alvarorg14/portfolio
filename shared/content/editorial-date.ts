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
