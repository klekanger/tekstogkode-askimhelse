import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? 'cy1pembp',
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  },
  // Types are generated from the Studio schema plus the GROQ queries in the frontend.
  // Run `pnpm typegen` (from the repo root) after changing the schema or a query.
  typegen: {
    path: '../frontend/src/**/*.{ts,tsx}',
    schema: './schema.json',
    generates: '../frontend/src/sanity/sanity.types.ts',
  },
})
