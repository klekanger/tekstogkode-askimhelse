import {defineMiddleware} from 'astro:middleware'
import {isPreviewHost} from './lib/preview-host'

/** Public pages: served from Vercel's CDN, refreshed in the background (ADR 0002). */
const PUBLIC_CACHE = 'public, s-maxage=60, stale-while-revalidate=86400'

/** Preview host: never cached, never indexed. */
const PREVIEW_CACHE = 'private, no-store'

export const onRequest = defineMiddleware(async (context, next) => {
  const preview = isPreviewHost(context.url)
  context.locals.preview = preview

  // Draft mode can only be turned on where responses are never cached.
  if (!preview && context.url.pathname.startsWith('/api/draft-mode/')) {
    return new Response('Not found', {status: 404})
  }

  const response = await next()

  if (preview) {
    response.headers.set('Cache-Control', PREVIEW_CACHE)
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return response
  }

  // Cache only successful page reads that don't set cookies, and keep any header a route set itself.
  const cacheable =
    context.request.method === 'GET' &&
    response.status === 200 &&
    !response.headers.has('Cache-Control') &&
    !response.headers.has('Set-Cookie')
  if (cacheable) {
    response.headers.set('Cache-Control', PUBLIC_CACHE)
  }

  return response
})
