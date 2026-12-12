/**
 * Aktuelt: news from the clinic and articles by the practitioners, at the fixed path /aktuelt.
 * Like Symptomer (src/lib/conditions.ts), the section stays hidden from visitors until the clinic switches on
 * «Vis Aktuelt på nettsiden» in Studio. Until then the pages answer 404 on the public host and are left out of
 * the menu, the front page, the footer and the sitemap, but editors can see them on the preview host.
 * The name («Aktuelt», «Nyheter», …) is set in Studio; the path never changes.
 */

export const NEWS_PATH = '/aktuelt'
const DEFAULT_NEWS_NAME = 'Aktuelt'

/** Same values as `ARTICLE_KINDS` in `studio/schemaTypes/documents.ts`. `filter` is the plural for the filter links. */
export const ARTICLE_KINDS = [
  {id: 'nyhet', label: 'Nyhet', filter: 'Nyheter'},
  {id: 'fagartikkel', label: 'Fagartikkel', filter: 'Fagartikler'},
] as const

type ArticleKind = (typeof ARTICLE_KINDS)[number]['id']

export function isArticleKind(value: string | null | undefined): value is ArticleKind {
  return ARTICLE_KINDS.some((kind) => kind.id === value)
}

export function kindLabel(kind: string | null | undefined): string {
  return ARTICLE_KINDS.find((k) => k.id === kind)?.label ?? 'Nyhet'
}

/** The name editors gave the section, or «Aktuelt». */
export function newsName(name: string | null | undefined): string {
  return name?.trim() || DEFAULT_NEWS_NAME
}

export function articleHref(slug: string): string {
  return `${NEWS_PATH}/${slug}`
}

/** Minutes at about 200 words a minute, never less than one. */
export function readingMinutes(wordCount: number | null | undefined): number {
  return Math.max(1, Math.round((wordCount ?? 0) / 200))
}

const longDate = new Intl.DateTimeFormat('nb-NO', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Oslo'})
const shortDate = new Intl.DateTimeFormat('nb-NO', {day: 'numeric', month: 'short', timeZone: 'Europe/Oslo'})
const isoDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Oslo'})

/** «2026-12-03T08:00:00Z» → «3. desember 2026», on the Norwegian calendar. */
export function formatArticleDate(dateTime: string): string {
  return longDate.format(new Date(dateTime))
}

/** «2026-12-03T08:00:00Z» → «3. des.». */
export function formatArticleShortDate(dateTime: string): string {
  return shortDate.format(new Date(dateTime))
}

/** «2026-12-03T08:00:00Z» → «2026-12-03», for `<time datetime>`. */
export function articleIsoDate(dateTime: string): string {
  return isoDate.format(new Date(dateTime))
}

/**
 * The first page holds the large lead article and a full grid under it; later pages hold a grid only.
 * The grid has three columns on desktop, so twelve fill four rows.
 */
const PAGE_SIZE = 12
const FIRST_PAGE_SIZE = PAGE_SIZE + 1

/** The slice of the list `?side=<page>` shows, as GROQ `[$start...$end]`. */
export function pageRange(page: number): {start: number; end: number} {
  const start = page <= 1 ? 0 : FIRST_PAGE_SIZE + (page - 2) * PAGE_SIZE
  return {start, end: start + (page <= 1 ? FIRST_PAGE_SIZE : PAGE_SIZE)}
}

/** `?side=2` → 2. Anything else is page 1, except values that aren't whole numbers above 1, which return null (404). */
export function parsePage(value: string | null): number | null {
  if (value === null) return 1
  return /^[1-9]\d*$/.test(value) ? Number(value) : null
}

/** The URL of one view of the list. Page 1 and «Alt» leave their parameter out, so each view has one URL. */
export function newsListHref(kind: ArticleKind | null, page = 1): string {
  const params = new URLSearchParams()
  if (kind) params.set('type', kind)
  if (page > 1) params.set('side', String(page))
  const query = params.toString()
  return query ? `${NEWS_PATH}?${query}` : NEWS_PATH
}
