import { nbNOLocale } from '@sanity/locale-nb-no'
import { visionTool } from '@sanity/vision'
import { defineConfig, type PluginOptions } from 'sanity'
import { unsplashImageAsset } from 'sanity-plugin-asset-source-unsplash'
import { media } from 'sanity-plugin-media'
import { presentationTool } from 'sanity/presentation'
import { structureTool } from 'sanity/structure'
import { resolve } from './presentation/resolve.ts'
import { schemaTypes } from './schemaTypes/index.ts'
import { singletonTypes, structure } from './structure.ts'

// Singletons (home page, settings, etc.) can only be published or reverted,
// never duplicated or deleted.
const singletonActions = new Set(['publish', 'discardChanges', 'restore'])

const projectId = process.env.SANITY_STUDIO_PROJECT_ID ?? 'cy1pembp'
const previewUrl = process.env.SANITY_STUDIO_PREVIEW_URL ?? 'http://localhost:4321'

/**
 * Set only by `pnpm dev` (see package.json). The local Studio then has one workspace per dataset, with a switcher
 * in the top bar, and Vision for trying GROQ. The deployed Studio, `sanity build` and the CLI (typegen) get the
 * single workspace below, so editors never see either.
 */
const local = process.env.SANITY_STUDIO_LOCAL === 'true'

const DATASETS = [
  {dataset: 'production', title: 'Produksjon'},
  {dataset: 'development', title: 'Utvikling'},
]

const workspace = (dataset: string, title: string, extraPlugins: PluginOptions[] = []) =>
  defineConfig({
    // The deployed workspace keeps its original name, which its deployed schema is stored under.
    name: local ? dataset : 'default',
    title,
    projectId,
    dataset,
    // Each local workspace gets its own path, e.g. /development/structure. The frontend's click-to-edit links
    // add the same path on localhost (frontend/astro.config.mjs).
    basePath: local ? `/${dataset}` : '/',

    plugins: [
      structureTool({structure, title: 'Innhold'}),
      presentationTool({
        title: 'Forhåndsvisning',
        resolve,
        previewUrl: {
          initial: previewUrl,
          // Must match frontend/src/pages/api/draft-mode/enable.ts
          previewMode: {enable: '/api/draft-mode/enable'},
        },
      }),
      // Norwegian Studio UI for the editors
      nbNOLocale(),
      media(),
      unsplashImageAsset(),
      ...extraPlugins,
    ],

    schema: {
      types: schemaTypes,
      // Hide singletons from the "Create new document" menu
      templates: (templates) => templates.filter(({schemaType}) => !singletonTypes.has(schemaType)),
    },

    document: {
      actions: (input, context) =>
        singletonTypes.has(context.schemaType)
          ? input.filter(({action}) => action && singletonActions.has(action))
          : input,
    },
  })

const deployedDataset = process.env.SANITY_STUDIO_DATASET ?? 'production'

export default local
  ? DATASETS.map(({dataset, title}) => workspace(dataset, title, [visionTool({defaultApiVersion: '2026-03-01'})]))
  : workspace(deployedDataset, deployedDataset === 'production' ? 'Askim Helse' : 'Askim Helse (DEV)')
