import {stegaClean} from '@sanity/client/stega'

export const TITLE_MAX = 60
const DESCRIPTION_MAX = 160

type Text = string | null | undefined

/**
 * «Page – Askim Helse», kept under 60 characters (docs/standards.md → SEO).
 * An editor's own SEO title is used as written. The home page is just the site name.
 */
export function pageTitle({seoTitle, title, siteName}: {seoTitle?: Text; title?: Text; siteName: string}): string {
  const own = clean(seoTitle)
  if (own) return own
  const page = clean(title)
  if (!page || page === siteName) return siteName
  const full = `${page} – ${siteName}`
  return full.length <= TITLE_MAX ? full : page
}

/** The first description that is set, cut at a word boundary to 160 characters. */
export function metaDescription(...candidates: Text[]): string | undefined {
  const text = candidates.map(clean).find(Boolean)
  if (!text || text.length <= DESCRIPTION_MAX) return text || undefined
  const cut = text.slice(0, DESCRIPTION_MAX - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:–-]+$/, '')}…`
}

/** Removes Visual Editing markers and collapses whitespace. Stega must never reach <head>. */
export function clean(value: Text): string {
  return stegaClean(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}
