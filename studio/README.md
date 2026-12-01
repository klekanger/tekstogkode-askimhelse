# Askim Helse – Sanity Studio

Content model, Presentation Tool setup and the WordPress migration. See the root README for setup.

## Content model

Studio labels are Norwegian; type names are English.

| In the Studio | Type | Notes |
|---|---|---|
| Forside | `homePage` (singleton) | Hero, highlight, closing text |
| Om oss | `aboutPage` (singleton) | The summary is also shown on the home page |
| Behandlinger – introtekst | `treatmentsPage` (singleton) | Intro above the treatment list, here and on the home page |
| Behandlinger | `treatment` | Linked to employees |
| Ansatte | `employee` | "Vis på nettsiden" hides people who have left |
| Kurs | `course` | Sessions with instructor and "fully booked" flag |
| Priser | `priceList` (singleton) | Groups with numeric prices |
| Kontakt oss | `contactPage` (singleton) | Address from settings, phone list from employees |
| Andre sider | `page` | Cookie policy, possibly Timeplan |
| Innstillinger | `siteSettings` (singleton) | Contact info, booking links, social links |

Principle: every piece of content lives in one place. On the WordPress site, treatments, staff and
the About text were duplicated on the home page and had drifted apart.

Singletons use fixed document IDs equal to their type name and cannot be created, duplicated or deleted.

## Files

- `sanity.config.ts` – Studio config: structure, Presentation Tool, Norwegian UI locale
- `structure.ts` – sidebar structure and the list of singletons
- `presentation/resolve.ts` – document → frontend URL mapping for the Presentation Tool
- `schemaTypes/` – schema
- `sanity.cli.ts` – CLI config, including TypeGen output to the frontend

## WordPress migration

```sh
pnpm wp:export     # fetches askimhelse.no → migration/out/
pnpm wp:import     # imports into the dataset from sanity.cli.ts (requires `sanity login`)
```

- Responses are cached in `migration/.cache/`. Use `--refresh` to fetch again, or
  `--source=https://...` to run against a copy of the site.
- `migration/out/report.md` lists everything that needs a manual check (conflicting texts, unused images, etc.).
- Images are downloaded in full size from the media library during import.
- Document IDs are deterministic, so `wp:import` can be re-run (`--replace` overwrites).
