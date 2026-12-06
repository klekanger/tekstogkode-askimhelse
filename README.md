# Askim Helse

New website for [askimhelse.no](https://askimhelse.no), replacing the WordPress site.

| Folder | What | Local URL |
|---|---|---|
| `studio/` | Sanity Studio (content model, Presentation Tool, WordPress migration) | http://localhost:3333 |
| `frontend/` | Astro site, server-rendered, with Sanity Visual Editing | http://localhost:4321 |

pnpm workspace. Node 24+.

## Getting started

```sh
pnpm install
pnpm dev            # runs Studio and frontend in parallel
```

### Environment variables

Create these files (they are git-ignored):

`studio/.env`

```sh
SANITY_STUDIO_PROJECT_ID=cy1pembp
SANITY_STUDIO_DATASET=production
SANITY_STUDIO_PREVIEW_URL=http://localhost:4321   # frontend loaded in the Presentation Tool
```

`frontend/.env`

```sh
PUBLIC_SANITY_PROJECT_ID=cy1pembp
PUBLIC_SANITY_DATASET=production
PUBLIC_SANITY_STUDIO_URL=http://localhost:3333    # where click-to-edit overlays point
PUBLIC_SITE_URL=http://localhost:4321
SANITY_API_READ_TOKEN=                            # Viewer token, server only, used in draft mode
SMTP2GO_API_KEY=                                  # course signups (ADR 0005); leave empty locally to log the emails instead
SIGNUP_FROM_EMAIL=                                # e.g. "Askim Helse <pamelding@askimhelse.no>"
```

`PREVIEW_HOST` is only needed on Vercel (see below). Locally, every request counts as the preview host.

The local Studio (`pnpm dev`) has a workspace per dataset, «Produksjon» at `/production` and «Utvikling» at `/development`, with a switcher in the top bar and the Vision tool for GROQ. `SANITY_STUDIO_DATASET` doesn't apply there. The deployed Studio has neither: it uses `SANITY_STUDIO_DATASET` alone. The frontend starts on `PUBLIC_SANITY_DATASET`. When a workspace opens the preview, `astro dev` switches to that workspace's dataset (`frontend/src/sanity/lib/local-dataset.ts`) until another workspace opens it, so with both open in separate tabs, the last one to load wins.

### One-time Sanity project setup

```sh
cd studio
pnpm exec sanity login
pnpm exec sanity cors add http://localhost:4321 --credentials
# Create a Viewer token at sanity.io/manage → API → Tokens and put it in frontend/.env
```

## Common tasks

```sh
pnpm typegen                     # regenerate frontend/src/sanity/sanity.types.ts after schema or query changes
pnpm typecheck                   # tsc (studio) + astro check (frontend)
pnpm build                       # build both apps
pnpm --filter studio wp:export   # export content from the WordPress site (see studio/README.md)
pnpm --filter studio wp:import   # import the export into the configured dataset
pnpm --filter frontend test:install  # once: download Chromium for Playwright
pnpm test                        # Playwright + axe against `astro dev` (or BASE_URL=https://… for a deployment)
```

In GitHub Actions, `CI` runs the type checks and the build on every pull request. `Preview checks` runs Playwright + axe and Lighthouse (`frontend/lighthouserc.cjs`) against each Vercel preview deployment. If the Vercel project has deployment protection on, add its «Protection Bypass for Automation» secret to the repository as `VERCEL_AUTOMATION_BYPASS_SECRET`.

## Deploying to Vercel

For the move from WordPress (content still to do, DNS, email, Search Console), see [`docs/launch-checklist.md`](docs/launch-checklist.md).


The frontend runs on Vercel with `@astrojs/vercel` (ADR 0001). One-time project setup:

1. Import the repo in Vercel. Set **Root Directory** to `frontend`; the framework is detected as Astro.
2. Add the environment variables:

   | Variable | Environments | Value |
   |---|---|---|
   | `PUBLIC_SANITY_PROJECT_ID` | all | `cy1pembp` |
   | `PUBLIC_SANITY_DATASET` | all | `production` |
   | `PUBLIC_SANITY_STUDIO_URL` | all | `https://askimhelse.sanity.studio` |
   | `PUBLIC_SITE_URL` | Production | `https://askimhelse.no` |
   | `SANITY_API_READ_TOKEN` | all (sensitive) | Viewer token |
   | `SMTP2GO_API_KEY` | all (sensitive) | API key from the clinic's SMTP2GO account, for course signups (ADR 0005) |
   | `SIGNUP_FROM_EMAIL` | all | `Askim Helse <pamelding@askimhelse.no>`, on a domain verified in SMTP2GO |
   | `PREVIEW_HOST` | Production | the editors' preview hostname, e.g. `forhandsvisning.askimhelse.no` |

3. Add the production domain and the preview hostname to the project. Both serve the same deployment.
4. Add the frontend origins to Sanity CORS (from `studio/`): the preview host with credentials (`pnpm exec sanity cors add <origin> --credentials`), the public host without (`pnpm exec sanity cors add <origin>`).
5. Put `SANITY_STUDIO_PREVIEW_URL="https://askimhelse-preview.vercel.app"` in `studio/.env.production` (it is baked into the Studio build), then run `pnpm --filter studio deploy`. Studio is served at https://askimhelse.sanity.studio.

### Caching and the preview host

`frontend/src/middleware.ts` decides per request (ADR 0002):

| Request | Cache-Control | Draft mode |
|---|---|---|
| Public host | `public, s-maxage=60, stale-while-revalidate=86400` (200 GET responses without cookies) | Off; `/api/draft-mode/*` answers 404 |
| Preview host (`PREVIEW_HOST`, Vercel preview deployments, `astro dev`) | `private, no-store`, plus `X-Robots-Tag: noindex` | Allowed |

Published content shows on the public host within about a minute of publishing. Functions run in `arn1` (Stockholm), set in `frontend/vercel.json`.

## How Visual Editing works

Follows Sanity's [Visual Editing with Astro](https://www.sanity.io/docs/visual-editing/astro-visual-editing) guide.

1. The Presentation Tool (`studio/sanity.config.ts`) loads the frontend's preview host in an iframe and calls
   `/api/draft-mode/enable`, which validates the request and sets the perspective cookie.
2. With the cookie set on the preview host, `loadQuery` (`frontend/src/sanity/lib/load-query.ts`) fetches drafts with
   stega-encoded strings.
3. `<VisualEditing />` in `frontend/src/layouts/BaseLayout.astro` draws click-to-edit overlays and
   reloads the page when content changes.

Contracts between the two apps (change one, check the other):

- `previewMode.enable` in the Studio ↔ `frontend/src/pages/api/draft-mode/enable.ts`
- URLs in `studio/presentation/resolve.ts` ↔ routes in `frontend/src/pages/`
- `PUBLIC_SANITY_STUDIO_URL` ↔ where the Studio runs
- CORS origin for the frontend (with credentials) in the Sanity project

Never render queried strings in `<head>` or compare them without `stegaClean()` – in draft mode they contain invisible characters.

## Conventions

- Code, comments, identifiers and docs are in English.
- Content and Studio labels are in Norwegian (the editors are Norwegian).
- URLs match the old WordPress site (`/om-oss`, `/behandlinger`, `/priser`, ...) to keep SEO.
- All GROQ queries live in `frontend/src/sanity/lib/queries.ts` and use `defineQuery` for TypeGen.
