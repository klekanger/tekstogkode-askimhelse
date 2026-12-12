import {perspectiveCookieName} from '@sanity/preview-url-secret/constants'
import type {AstroCookies} from 'astro'

/** The parts of an Astro request that decide draft mode. Pass `Astro` from a page or layout. */
interface DraftModeContext {
  cookies: AstroCookies
  locals: App.Locals
}

/**
 * Draft mode is on when the perspective cookie is set by /api/draft-mode/enable,
 * and only on the preview host: the public host is cached, so it must never render drafts (ADR 0002).
 */
export function isDraftMode({cookies, locals}: DraftModeContext): boolean {
  return locals.preview && cookies.has(perspectiveCookieName)
}

/** Spread the result into `loadQuery` on every page. */
export function getDraftModeProps(context: DraftModeContext) {
  return {
    preview: context.locals.preview,
    perspectiveCookie: isDraftMode(context) ? context.cookies.get(perspectiveCookieName)?.value : undefined,
  }
}
