import {perspectiveCookieName} from '@sanity/preview-url-secret/constants'
import type {APIRoute} from 'astro'
import {sanityClient} from 'sanity:client'
import {validatePreviewSecret} from '../../../sanity/lib/local-dataset'

/** Called by the Presentation Tool to turn on draft mode. Path must match studio/sanity.config.ts. */
export const GET: APIRoute = async ({request, cookies, redirect}) => {
  const token = import.meta.env.SANITY_API_READ_TOKEN
  if (!token) {
    return new Response('Server misconfigured: missing read token', {status: 500})
  }

  const {isValid, redirectTo = '/', studioPreviewPerspective} = await validatePreviewSecret(
    sanityClient.withConfig({token}),
    request.url,
  )
  if (!isValid) {
    return new Response('Invalid secret', {status: 401})
  }

  // Safari drops unpartitioned third-party cookies. Inside the Studio's cross-site iframe,
  // set the CHIPS Partitioned attribute; top-level requests stay unpartitioned.
  const partitioned =
    request.headers.get('sec-fetch-dest') === 'iframe' && request.headers.get('sec-fetch-site') === 'cross-site'

  cookies.set(perspectiveCookieName, studioPreviewPerspective ?? 'drafts', {
    // Not following perspective changes from the Studio, so the cookie can be httpOnly.
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/',
    partitioned,
  })

  return redirect(redirectTo, 307)
}
