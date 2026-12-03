/**
 * Opening hours from `siteSettings.openingHours`. Days are stored as schema.org day names
 * (also used for JSON-LD), and shown in Norwegian: «Man–fre 08.00–16.00».
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
const SHORT = ['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn']

export interface OpeningHoursRow {
  days?: string[] | null
  opens?: string | null
  closes?: string | null
}

/** «Monday … Friday» → «Man–fre». Days that aren't consecutive are listed: «Man, ons». */
export function formatDays(days: string[]): string {
  const indexes = [...new Set(days.map((d) => DAYS.indexOf(d as (typeof DAYS)[number])).filter((i) => i >= 0))].sort()
  if (indexes.length === 0) return ''
  const consecutive = indexes.length > 2 && indexes.every((day, i) => i === 0 || day === indexes[i - 1]! + 1)
  const text = consecutive
    ? `${SHORT[indexes[0]!]}–${SHORT[indexes.at(-1)!]}`
    : indexes.map((i) => SHORT[i]).join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** «08:00» → «08.00», the Norwegian way of writing times. */
export const formatTime = (time: string) => time.replace(':', '.')

export function openingHoursLines(rows: OpeningHoursRow[] | null | undefined): {days: string; hours: string}[] {
  return (rows ?? [])
    .filter((row) => row.days?.length && row.opens && row.closes)
    .map((row) => ({days: formatDays(row.days!), hours: `${formatTime(row.opens!)}–${formatTime(row.closes!)}`}))
}
