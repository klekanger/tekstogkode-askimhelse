/** Main menu, in the order of the design. Shared by the header, the mobile menu and the footer. */
export const MAIN_NAVIGATION = [
  {label: 'Behandlinger', href: '/behandlinger'},
  {label: 'Kurs og trening', href: '/kurs'},
  {label: 'Priser', href: '/priser'},
  {label: 'Om oss', href: '/om-oss'},
  {label: 'Kontakt', href: '/kontakt-oss'},
]

/** The main menu, with «Symptomer» after «Behandlinger» once the clinic has switched it on in Studio (src/lib/conditions.ts). */
export function mainNavigation(showConditions: boolean) {
  if (!showConditions) return MAIN_NAVIGATION
  const [treatments, ...rest] = MAIN_NAVIGATION
  return [treatments, {label: 'Symptomer', href: '/symptomer'}, ...rest]
}

/** True for the menu item that owns the current page, including its subpages. */
export function isCurrent(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** «69 88 07 00» → «tel:+4769880700». */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '')
  return `tel:${digits.startsWith('+') || digits.length !== 8 ? digits : `+47${digits}`}`
}

/** «69880700» → «69 88 07 00». Other formats are left as entered. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\s/g, '')
  return /^\d{8}$/.test(digits) ? digits.replace(/(\d{2})(?=\d)/g, '$1 ') : phone.trim()
}
