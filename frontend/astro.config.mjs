// @ts-check
import node from '@astrojs/node'
import sanity from '@sanity/astro'
import {defineConfig} from 'astro/config'
import {loadEnv} from 'vite'

const {PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET, PUBLIC_SANITY_STUDIO_URL, PUBLIC_SITE_URL} = loadEnv(
  process.env.NODE_ENV ?? 'development',
  process.cwd(),
  '',
)

export default defineConfig({
  site: PUBLIC_SITE_URL || 'https://askimhelse.no',
  // Visual editing needs server rendering: draft mode is decided per request from a cookie.
  output: 'server',
  // TODO: swap for the adapter of the chosen host (see plan). Node works anywhere.
  adapter: node({mode: 'standalone'}),
  // Keep the WordPress URLs (no trailing slash) so existing links and SEO keep working.
  trailingSlash: 'never',
  integrations: [
    sanity({
      projectId: PUBLIC_SANITY_PROJECT_ID || 'cy1pembp',
      dataset: PUBLIC_SANITY_DATASET || 'production',
      apiVersion: '2026-03-01',
      // Draft content must be fresh; published content can use the CDN later (see load-query.ts).
      useCdn: false,
      stega: {
        studioUrl: PUBLIC_SANITY_STUDIO_URL || 'http://localhost:3333',
      },
    }),
  ],
  vite: {
    // Pre-bundle CommonJS deps used by the Visual Editing overlays (dev server only).
    optimizeDeps: {
      include: [
        'react/compiler-runtime',
        'react/jsx-runtime',
        'lodash/isObject.js',
        'lodash/groupBy.js',
        'lodash/keyBy.js',
        'lodash/partition.js',
        'lodash/sortedIndex.js',
      ],
    },
  },
})
