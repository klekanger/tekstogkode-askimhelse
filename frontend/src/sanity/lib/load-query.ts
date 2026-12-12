import type {ClientPerspective, QueryParams} from '@sanity/client'
import {sanityClient} from 'sanity:client'

const token = import.meta.env.SANITY_API_READ_TOKEN

function parsePerspective(raw: string | undefined): ClientPerspective | undefined {
  if (!raw) return undefined
  const decoded = decodeURIComponent(raw)
  if (decoded.startsWith('[')) {
    try {
      return JSON.parse(decoded) as ClientPerspective
    } catch {
      return undefined
    }
  }
  return decoded as ClientPerspective
}

/**
 * `$now` for queries that show articles from their publish time: the current time rounded down to the minute.
 * A param instead of GROQ's now() changes the query once a minute, so Sanity's API CDN can't keep serving a result
 * from before an article's publish time; a minute is also how long the page cache keeps a page (middleware.ts).
 */
function currentMinute(): string {
  const now = new Date()
  now.setUTCSeconds(0, 0)
  return now.toISOString()
}

/**
 * Fetches content for a page. Fills in `$now` when the query uses it (see `currentMinute`).
 * - Published mode (visitors): published perspective, no token, no stega. Read through Sanity's API CDN on the
 *   public host only: it can lag a publish, and the preview host should show what was just published (ADR 0002).
 * - Draft mode (Presentation Tool): draft perspective, token, stega + source maps for overlays.
 */
export async function loadQuery<QueryResponse>({
  query,
  params,
  perspectiveCookie,
  preview = false,
}: {
  query: string
  params?: QueryParams
  perspectiveCookie?: string | undefined
  preview?: boolean
}) {
  const draftMode = Boolean(perspectiveCookie)
  if (draftMode && !token) {
    throw new Error('The `SANITY_API_READ_TOKEN` environment variable is required during Visual Editing.')
  }

  const perspective: ClientPerspective = draftMode
    ? (parsePerspective(perspectiveCookie) ?? 'drafts')
    : 'published'

  // Public published reads go through Sanity's API CDN; drafts and the preview host must be fresh.
  const client = draftMode || preview ? sanityClient : sanityClient.withConfig({useCdn: true})

  const {result, resultSourceMap} = await client.fetch<QueryResponse>(query, query.includes('$now') ? {now: currentMinute(), ...params} : (params ?? {}), {
    filterResponse: false,
    perspective,
    resultSourceMap: draftMode ? 'withKeyArraySelector' : false,
    stega: draftMode,
    ...(draftMode ? {token} : {}),
  })

  return {data: result, sourceMap: resultSourceMap, perspective}
}
