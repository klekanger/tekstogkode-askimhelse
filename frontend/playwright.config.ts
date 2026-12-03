import {defineConfig, devices} from '@playwright/test'

/**
 * End-to-end and accessibility tests (docs/standards.md → Checks on every pull request).
 * - Locally: starts `astro dev` and tests http://localhost:4399.
 * - In CI: `BASE_URL` is the Vercel preview deployment. `VERCEL_AUTOMATION_BYPASS_SECRET` gets past
 *   Vercel's deployment protection when it is on.
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:4399'
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', {open: 'never'}]] : 'list',
  use: {
    baseURL,
    locale: 'nb-NO',
    trace: 'retain-on-failure',
    extraHTTPHeaders: bypass ? {'x-vercel-protection-bypass': bypass, 'x-vercel-set-bypass-cookie': 'true'} : {},
  },
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome']}},
    {name: 'mobile', use: {...devices['Pixel 7']}},
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {command: 'pnpm astro dev --port 4399 --ignore-lock', url: baseURL, reuseExistingServer: true, timeout: 120_000},
})
