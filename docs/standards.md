# Standards

Rules every change to the site follows. The reasons behind the bigger choices are in [`docs/adr/`](adr/).

## Language

- Code, comments, identifiers and docs are in English.
- Site copy and Studio labels are in Norwegian (bokmål). `<html lang="nb">`.

## Styling

- Tailwind v4 through `@tailwindcss/vite`. Design tokens live in `@theme` in `frontend/src/styles/global.css`, and nothing else defines colours, fonts or radii.
- Green palette, matched to the clinic's wall colour (Jotun 7685 Subtle Green). From the design canvas, «Fargepalett – grønn».

  | Token | Value | Use |
  |---|---|---|
  | moss | `#373e28` | Headings, links, dark boxes |
  | moss-dark | `#262c1c` | Footer |
  | sage | `#4e6237` | Accent: «Bestill time», short rules, current page |
  | sage-dark | `#3f5029` | Hover on sage buttons |
  | ink / ink-soft | `#303229` / `#45483c` | Body text / lead and card text |
  | muted | `#5a5f4f` | Eyebrows, metadata |
  | surface | `#e6e7e1` | Intro sections, course section |
  | border | `#d7d9cf` | Cards and rows |
  | border-strong | `#858a76` | Borders that identify a control (3:1) |
  | sage-light | `#c9d1b6` | Top band on course cards |
  | clay / clay-light | `#7f3f21` / `#f4e6df` | Course urgency: «Fullt – venteliste», «Starter om …» |
  | logo | `#152248` | The logo keeps its own navy |

- Fonts: Asap 500/600/700 for headings and Inter 400/500/600 for body text. They are self-hosted with a Latin subset that includes æøå, and are never loaded from Google's CDN (ADR 0003).
- No Tailwind Typography plugin. Portable Text is styled by the `.prose` rules in `global.css`: a 60–75 character measure, line-height 1.6 and `text-wrap: pretty`.
- Buttons are pills at least 44×44 px. Cards use radius 20–28 px.

## Rendering and caching

- `output: 'server'` on Vercel. Middleware sets cache headers from the request host only (ADR 0002):
  - Public host: `public, s-maxage=60, stale-while-revalidate=86400`.
  - Preview host: `private, no-store` and `X-Robots-Tag: noindex`.
- Published reads use the Sanity CDN without a token. Only draft mode uses `SANITY_API_READ_TOKEN`, and only on the server.
- Public pages ship close to no JavaScript. Interactive parts (menu, «Bestill time») are native `<dialog>` plus a few lines of script. Add no framework islands without a reason.
- Content lives in one place. Pages reference `treatment`, `employee` and `course` documents and never copy their text.

## SEO

- Every page renders through the `<Seo>` component. It produces:
  - a title of the form «Page – Askim Helse», under 60 characters
  - a meta description of at most 160 characters, falling back to the summary
  - a self-referencing canonical
  - Open Graph tags with a 1200×630 image
- Structured data (JSON-LD):

  | Page | Schema |
  |---|---|
  | Every page | `MedicalClinic` |
  | Treatment pages | `Service` (or `MedicalTherapy`) with `offers`, plus `BreadcrumbList` |
  | Om oss | `Person` per practitioner |
  | Kurs | `Course` + `CourseInstance` |
  | Symptomer | `MedicalWebPage` about a `MedicalCondition`, with `possibleTreatment`, plus `BreadcrumbList` |
| Aktuelt articles | `NewsArticle` (nyhet) or `Article` (fagartikkel), author as `Person` or the clinic, plus `BreadcrumbList` |
  | FAQ blocks | `FAQPage` |

- URLs have no trailing slash and keep their WordPress paths. A path that changes gets a permanent redirect in `vercel.json`, never a 404.
- `/sitemap.xml` and `/robots.txt` are endpoints built from Sanity. The preview host and Vercel preview URLs are never indexable.
- Images go through the Sanity image URL builder with `srcset`, `sizes`, explicit `width` and `height`, and AVIF/WebP. The LCP image gets `fetchpriority="high"`; everything else is lazy.
- Performance targets (mobile, p75):

  | Metric | Target |
  |---|---|
  | LCP | < 2.0 s |
  | CLS | < 0.05 |
  | INP | < 100 ms |

## Accessibility (WCAG 2.2 AA)

- Landmarks (`header`, `nav`, `main`, `footer`), a skip link to `main`, one `h1` per page and no skipped heading levels.
- Visible `:focus-visible` on everything interactive. Never remove an outline without a replacement.
- Text contrast is at least 4.5:1 (3:1 for large text). Check any new colour pair before use.
- Dialogs use `<dialog>` with `showModal()` and return focus on close. Toggles expose `aria-expanded` or `aria-pressed`.
- Links that leave the site say where they go, for example «bestille.no, åpnes i ny fane».
- Meaningful images need `alt`. Decorative images use `alt=""`, and the Studio schema enforces this.
- Respect `prefers-reduced-motion`. Nothing works only on hover. Pages reflow at 320 px width and 200% zoom.
- Portable Text allows only H2 and H3, links with text, and no colours or underline.

## Checks on every pull request

- `pnpm typecheck` and `pnpm build` (the `CI` workflow).
- Playwright + `@axe-core/playwright` on every template against the Vercel preview, with zero violations (the `Preview checks` workflow, `pnpm test` locally). The SEO test walks every page in the sitemap.
- Lighthouse CI on the main templates: accessibility 100, performance, best practices and SEO at least 90, CLS under 0.05.
- After a schema or GROQ change, run `pnpm typegen` and commit the result.
