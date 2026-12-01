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
```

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
```

## How Visual Editing works

Follows Sanity's [Visual Editing with Astro](https://www.sanity.io/docs/visual-editing/astro-visual-editing) guide.

1. The Presentation Tool (`studio/sanity.config.ts`) loads the frontend in an iframe and calls
   `/api/draft-mode/enable`, which validates the request and sets the perspective cookie.
2. With the cookie set, `loadQuery` (`frontend/src/sanity/lib/load-query.ts`) fetches drafts with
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
