import {nbNOLocale} from '@sanity/locale-nb-no'
import {defineConfig} from 'sanity'
import {presentationTool} from 'sanity/presentation'
import {structureTool} from 'sanity/structure'
import {resolve} from './presentation/resolve.ts'
import {schemaTypes} from './schemaTypes/index.ts'
import {singletonTypes, structure} from './structure.ts'

// Singletons (home page, settings, etc.) can only be published or reverted,
// never duplicated or deleted.
const singletonActions = new Set(['publish', 'discardChanges', 'restore'])

const isProduction = process.env.SANITY_STUDIO_DATASET === 'production'
const previewUrl = process.env.SANITY_STUDIO_PREVIEW_URL ?? 'http://localhost:4321'

export default defineConfig({
  name: 'default',
  title: `Askim Helse ${isProduction ? '' : '(DEV)'}`,
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? 'cy1pembp',
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',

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
