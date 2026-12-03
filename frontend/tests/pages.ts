import type {APIRequestContext} from '@playwright/test'

/** Every page in the sitemap, as paths, so the tests follow the content. */
export async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const xml = await (await request.get('/sitemap.xml')).text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]!).pathname)
}

/** One page per template, for the slower checks. */
export const TEMPLATES = ['/', '/behandlinger', '/behandlinger/osteopati', '/priser', '/om-oss', '/kurs', '/kontakt-oss', '/personvern']
