import {perspectiveCookieName} from '@sanity/preview-url-secret/constants'
import type {AstroCookies} from 'astro'

/**
 * Draft mode is on when the perspective cookie is set by /api/draft-mode/enable.
 * Spread the result into `loadQuery` on every page.
 */
export function getDraftModeProps(cookies: AstroCookies) {
  return {
    perspectiveCookie: cookies.get(perspectiveCookieName)?.value,
  }
}

export function isDraftMode(cookies: AstroCookies): boolean {
  return cookies.has(perspectiveCookieName)
}
