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
 * Fetches content for a page.
 * - Published mode (visitors): published perspective, no token, no stega.
 * - Draft mode (Presentation Tool): draft perspective, token, stega + source maps for overlays.
 */
export async function loadQuery<QueryResponse>({
  query,
  params,
  perspectiveCookie,
}: {
  query: string
  params?: QueryParams
  perspectiveCookie?: string | undefined
}) {
  const draftMode = Boolean(perspectiveCookie)
  if (draftMode && !token) {
    throw new Error('The `SANITY_API_READ_TOKEN` environment variable is required during Visual Editing.')
  }

  const perspective: ClientPerspective = draftMode
    ? (parsePerspective(perspectiveCookie) ?? 'drafts')
    : 'published'

  // Published reads go through Sanity's API CDN; drafts must be fresh.
  const client = draftMode ? sanityClient : sanityClient.withConfig({useCdn: true})

  const {result, resultSourceMap} = await client.fetch<QueryResponse>(query, params ?? {}, {
    filterResponse: false,
    perspective,
    resultSourceMap: draftMode ? 'withKeyArraySelector' : false,
    stega: draftMode,
    ...(draftMode ? {token} : {}),
  })

  return {data: result, sourceMap: resultSourceMap, perspective}
}
