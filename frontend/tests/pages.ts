import type {APIRequestContext} from '@playwright/test'

/**
 * Every page in the sitemap, as paths, so the tests follow the content.
 * Tests must pass whatever editors write in Sanity: pick pages from here rather than naming slugs.
 */
export async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get('/sitemap.xml')).text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname)
}

/** The first page under `prefix` (e.g. «/behandlinger/») in the sitemap, or undefined when there is none. */
export async function firstPathUnder(request: APIRequestContext, prefix: string): Promise<string | undefined> {
  return (await sitemapPaths(request)).find((path) => path.startsWith(prefix) && path.length > prefix.length)
}

/** One page per fixed template, for the slower checks. */
export const TEMPLATES = ['/', '/behandlinger', '/priser', '/om-oss', '/kurs', '/kontakt-oss', '/personvern']

/** Templates for content pages: the first page of each kind in the sitemap is checked. */
export const CONTENT_TEMPLATES = ['/behandlinger/', '/aktuelt/']
