---
status: accepted
date: 2026-12-03
---

# Astro and Sanity replace WordPress

askimhelse.no moves off WordPress to an Astro frontend (server output) with content in Sanity, edited through Sanity's Visual Editing. The clinic's staff edit the site themselves, so they need live preview and click-to-edit without a WordPress install, plugins and theme to keep patched. The work is sold at a fixed price (18 000 kr) with a monthly hosting fee, so the stack must be cheap to run and quick to change.

## Considered options

- **Keep WordPress and redesign the theme.** Rejected: the plugin and update burden stays. The current content is duplicated across pages and has drifted apart, and a new theme would not fix that.
- **Static Astro site (`output: 'static'`) with Sanity.** Rejected: Visual Editing decides draft mode per request from a cookie, which needs server rendering. A static build could only preview through a separate deploy.
- **A different headless CMS.** Not pursued: Sanity's Presentation tool gives click-to-edit on the real page, which is the main thing the editors gain.

## Consequences

- `output: 'server'` on Vercel (`@astrojs/vercel`), on the same Pro team as other client projects. `@astrojs/node` in the scaffold is a placeholder until the adapter is swapped.
- Each piece of content lives in exactly one document: singletons for pages, and `treatment`, `employee` and `course` documents that pages reference. The home page must not hold its own copies of treatment or staff text.
- The WordPress URLs are kept, with `trailingSlash: 'never'`, so existing links and search rankings keep working.
- Booking stays in the external systems (bestille.no and EasyPractice), linked per practitioner (ADR 0004). We do not build booking ourselves.
- Published pages are read without a token. Only draft mode uses the viewer token (`SANITY_API_READ_TOKEN`), and that token never reaches the browser.
