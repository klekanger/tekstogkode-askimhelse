/** Formatting for site copy, in Norwegian. */

const NUMBER_WORDS = ['null', 'én', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv']

/** 6 → «seks». Numbers above twelve stay as digits, as in Norwegian style guides. */
export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n)
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Shortens text to at most `max` characters at a word boundary, ending in «…». */
export function excerpt(text: string | null | undefined, max = 150): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:–-]+$/, '')}…`
}

/** «Marlén Torp Lilleng» → «Marlén». */
export function firstName(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? ''
}

const longDate = new Intl.DateTimeFormat('nb-NO', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})

/** «2026-08-26» → «onsdag 26. august 2026». Parsed as a calendar date, so the time zone can't shift the day. */
export function formatLongDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return longDate.format(new Date(Date.UTC(y!, m! - 1, d!, 12)))
}

/** Today's date in Norway as «YYYY-MM-DD», for comparing with Sanity `date` fields. */
export function todayInNorway(): string {
  return new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Oslo'}).format(new Date())
}

/** «Kognitiv terapi» → «kognitiv terapi» mid-sentence, but names with more capitals («Pain Reprocessing Therapy») stay. */
export function inSentence(name: string): string {
  return /[A-ZÆØÅ]/.test(name.slice(1)) ? name : name.charAt(0).toLowerCase() + name.slice(1)
}

const parseDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!, 12))
}
const shortDate = new Intl.DateTimeFormat('nb-NO', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'})
const shortMonth = new Intl.DateTimeFormat('nb-NO', {month: 'short', timeZone: 'UTC'})

/** «2026-12-16» → «ons. 16. des.». */
export function formatShortDate(date: string): string {
  return shortDate.format(parseDate(date))
}

/** «2026-12-16» → {day: «16», month: «des»}, for a calendar tile. */
export function dateTile(date: string): {day: string; month: string} {
  const d = parseDate(date)
  return {day: String(d.getUTCDate()), month: shortMonth.format(d).replace('.', '')}
}

/** Whole days from `from` to `to`, both «YYYY-MM-DD». */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000)
}
