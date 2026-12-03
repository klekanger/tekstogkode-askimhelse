---
status: accepted
date: 2026-12-03
---

# Editors preview on a separate host where nothing is cached

The site is served from Vercel's CDN (`Cache-Control: public, s-maxage=60, stale-while-revalidate=86400`). Visual Editing switches draft mode with a cookie on the same URLs, and the CDN doesn't key its cache on that cookie. So one deployment answers on two hosts. The public host is cached. The preview host (`PREVIEW_HOST`, also used by Vercel preview deployments) sends `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`, and it is the only host where the draft-mode routes work. Sanity's Presentation tool points at the preview host.

## Considered options

- **Same host, `no-store` only when the draft cookie is set.** Rejected: a public page already in the CDN cache would still be served to an editor in draft mode, so their edits seem not to show up.
- **Vercel ISR with a bypass token.** Rejected: more moving parts, and the cache rules would still differ by cookie on one host.
- **A second Vercel project for preview.** Rejected: two deployments to keep in sync for no gain.

## Consequences

- Middleware decides caching from the request host. Never set public cache headers based on anything else.
- The preview host must be a Sanity CORS origin (with credentials), and it must never be indexed.
- Published content shows up to about a minute after publishing. If that becomes a problem, add a Sanity webhook that purges Vercel's cache, rather than lowering the TTL to zero.
