import {NEWS_PATH} from './news'

/**
 * Whether this request may see a section the clinic can switch off in Studio (Symptomer, Aktuelt).
 * Switched off, its pages answer 404 on the public host but stay visible to editors on the preview host.
 */
export function sectionVisible(showInMenu: boolean | null | undefined, preview: boolean): boolean {
  return showInMenu === true || preview
}

export interface NavLink {
  label: string
  href: string
}

/** A link in a dropdown, with a line under it and an icon (`NAV_ICONS`). */
export interface NavSubLink extends NavLink {
  description: string
  icon: keyof typeof NAV_ICONS
}

/** A menu item that opens a dropdown instead of going to a page. */
export interface NavGroup {
  label: string
  id: string
  items: NavSubLink[]
}

export type NavItem = NavLink | NavGroup

export const isGroup = (item: NavItem): item is NavGroup => 'items' in item

export interface NavigationOptions {
  /** Puts «Symptomer» after «Behandlinger» once the clinic has switched it on in Studio (src/lib/conditions.ts). */
  showConditions: boolean
  /** Aktuelt's name, once the clinic has switched it on (src/lib/news.ts). */
  newsName: string | null
  /** «Rådhusgata 23, Askim · 69 88 07 00», under «Kontakt og åpningstider». */
  contactLine: string
}

/** The main menu from the design: «Om oss» opens a dropdown with the clinic, the team, Aktuelt and contact. */
export function mainNavigation({showConditions, newsName, contactLine}: NavigationOptions): NavItem[] {
  const about: NavGroup = {
    label: 'Om oss',
    id: 'om-oss',
    items: [
      {label: 'Om klinikken', href: '/om-oss', description: 'Hvem vi er og hvordan vi jobber', icon: 'clinic'},
      {label: 'Behandlerne våre', href: '/om-oss#behandlere', description: 'Behandlere med ulik fagbakgrunn', icon: 'team'},
      ...(newsName ? [{label: newsName, href: NEWS_PATH, description: 'Nyheter og fagartikler', icon: 'news' as const}] : []),
      {label: 'Kontakt og åpningstider', href: '/kontakt-oss', description: contactLine || 'Adresse, telefon og kart', icon: 'contact'},
    ],
  }
  return [
    {label: 'Behandlinger', href: '/behandlinger'},
    ...(showConditions ? [{label: 'Symptomer', href: '/symptomer'}] : []),
    {label: 'Kurs', href: '/kurs'},
    {label: 'Priser', href: '/priser'},
    about,
  ]
}

/** Lucide-style stroke icons for the dropdown, 24×24. */
export const NAV_ICONS = {
  clinic: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M12 10v4', 'M10 12h4'],
  team: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  news: ['M4 22h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9c0-1.1.9-2 2-2h2', 'M18 14h-8', 'M15 18h-5', 'M10 6h8v4h-8z'],
  contact: ['M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z', 'M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
} as const

/**
 * True for the menu item that owns the current page, including its subpages.
 * Links with a #fragment never count, so «Behandlerne våre» doesn't light up with «Om klinikken».
 */
export function isCurrent(href: string, pathname: string): boolean {
  if (href.includes('#')) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** True when the current page is one of the group's. */
export function isCurrentGroup(group: NavGroup, pathname: string): boolean {
  return group.items.some((item) => isCurrent(item.href, pathname))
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

/**
 * The always-on pages of the main menu as plain links, for the 404 page: the dropdown flattened, without
 * #fragment links.
 */
export const KEY_PAGES: NavLink[] = mainNavigation({showConditions: false, newsName: null, contactLine: ''})
  .flatMap((item) => (isGroup(item) ? item.items : [item]))
  .filter((link) => !link.href.includes('#'))
  .map(({label, href}) => ({label, href}))
