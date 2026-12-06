// @ts-check
import vercel from '@astrojs/vercel'
import sanity from '@sanity/astro'
import tailwindcss from '@tailwindcss/vite'
import {defineConfig, fontProviders} from 'astro/config'
import {loadEnv} from 'vite'

const {PUBLIC_SANITY_PROJECT_ID, PUBLIC_SANITY_DATASET, PUBLIC_SANITY_STUDIO_URL, PUBLIC_SITE_URL} = loadEnv(
  process.env.NODE_ENV ?? 'development',
  process.cwd(),
  '',
)

const dataset = PUBLIC_SANITY_DATASET || 'production'

// Click-to-edit links. The local Studio (`pnpm dev`) has one workspace per dataset at /<dataset>, so links on
// localhost open the workspace for the dataset this frontend reads. The deployed Studio has a single workspace.
const studioBase = PUBLIC_SANITY_STUDIO_URL || 'http://localhost:3333'
const studioUrl = new URL(studioBase).hostname === 'localhost' ? `${studioBase.replace(/\/$/, '')}/${dataset}` : studioBase

export default defineConfig({
  site: PUBLIC_SITE_URL || 'https://askimhelse.no',
  // Visual editing needs server rendering: draft mode is decided per request from a cookie.
  output: 'server',
  // Caching is set per host in src/middleware.ts (ADR 0002), so ISR stays off.
  adapter: vercel(),
  // Keep the WordPress URLs (no trailing slash) so existing links and SEO keep working.
  trailingSlash: 'never',
  // Fonts are downloaded at build time and served from our own domain, never from Google's CDN (ADR 0003).
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Asap',
      cssVariable: '--font-asap',
      weights: [500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: [400, 500, 600],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
  ],
  integrations: [
    sanity({
      projectId: PUBLIC_SANITY_PROJECT_ID || 'cy1pembp',
      dataset,
      apiVersion: '2026-03-01',
      // Draft reads must be fresh; published reads opt into the API CDN in load-query.ts.
      useCdn: false,
      stega: {
        studioUrl,
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Pre-bundle the CommonJS deps of the Visual Editing overlays (dev server only). The frontend doesn't depend on
    // React itself, so Vite can't find it from here; the nested form reaches it through the overlays' own packages.
    // Without this the browser gets React's raw CommonJS and the Presentation Tool can't connect.
    optimizeDeps: {
      include: [
        'react',
        'react/compiler-runtime',
        'react/jsx-runtime',
        'react-dom',
        'react-dom/client',
        'react-is',
        'styled-components',
      ].map((dep) => `@sanity/astro > @sanity/visual-editing > ${dep}`),
    },
  },
})
