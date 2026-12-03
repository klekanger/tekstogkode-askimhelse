/**
 * Decides whether a request is on the preview host (ADR 0002).
 *
 * Preview requests are never cached or indexed, and are the only ones where draft mode works:
 * - local development
 * - Vercel preview deployments (`VERCEL_ENV=preview`)
 * - hosts listed in `PREVIEW_HOST` (comma-separated), for the editors' preview domain on production
 */
export function isPreviewHost(url: URL): boolean {
  if (import.meta.env.DEV) return true
  if (process.env.VERCEL_ENV === 'preview') return true

  const previewHosts = (process.env.PREVIEW_HOST ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)

  return previewHosts.includes(url.hostname.toLowerCase())
}
