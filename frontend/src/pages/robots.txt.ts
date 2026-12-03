import type {APIRoute} from 'astro'
import {isPreviewHost} from '../lib/preview-host'

/** The public site is open to crawlers. The preview host and Vercel preview deployments are closed (ADR 0002). */
export const GET: APIRoute = ({site, url}) => {
  const body = isPreviewHost(url)
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL('/sitemap.xml', site ?? url.origin).href}\n`
  return new Response(body, {headers: {'Content-Type': 'text/plain; charset=utf-8'}})
}
