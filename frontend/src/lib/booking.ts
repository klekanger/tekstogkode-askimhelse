/**
 * Groups for the «Bestill time» chooser (ADR 0004): pick a profession, then a practitioner, and leave
 * for their booking system. Training is booked through the course page instead.
 */

export interface BookablePractitioner {
  _id: string
  name: string | null
  role: string | null
  professions: string[] | null
  bookingUrl: string | null
}

export interface BookingGroup<P> {
  id: string
  label: string
  practitioners: P[]
}

/** The chooser's order and wording. «Trening» is not here: it links to /kurs. */
const GROUPS = [
  {id: 'osteopat', label: 'Osteopat'},
  {id: 'naprapat', label: 'Naprapat'},
  {id: 'kognitiv-terapeut', label: 'Kognitiv terapi'},
]

export function bookingGroups<P extends BookablePractitioner>(practitioners: P[]): BookingGroup<P>[] {
  return GROUPS.map((group) => ({
    ...group,
    practitioners: practitioners.filter((p) => p.bookingUrl && p.professions?.includes(group.id)),
  })).filter((group) => group.practitioners.length > 0)
}

const KNOWN_HOSTS: Record<string, string> = {
  'bestille.no': 'bestille.no',
  'easypractice.net': 'EasyPractice',
}

/** «bestille.no» or «EasyPractice», for telling visitors where a link takes them. */
export function bookingSystemName(url: string): string {
  let host: string
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'bookingsystemet'
  }
  const known = Object.keys(KNOWN_HOSTS).find((domain) => host === domain || host.endsWith(`.${domain}`))
  return known ? KNOWN_HOSTS[known] : host
}

/** The systems a group's links go to, e.g. «bestille.no» or «bestille.no og EasyPractice». */
export function bookingSystemsFor(practitioners: BookablePractitioner[]): string {
  const names = [...new Set(practitioners.flatMap((p) => (p.bookingUrl ? [bookingSystemName(p.bookingUrl)] : [])))]
  return new Intl.ListFormat('nb', {type: 'conjunction'}).format(names)
}
