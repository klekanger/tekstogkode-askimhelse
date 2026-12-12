import {expect, test} from '@playwright/test'
import {TITLE_MAX} from '../src/lib/seo'
import {sitemapPaths} from './pages'

test('every page in the sitemap has the basics for search engines', async ({page, request}) => {
  const paths = await sitemapPaths(request)
  expect(paths.length).toBeGreaterThan(5)

  for (const path of paths) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)

    // querySelectorAll doesn't see into shadow roots, such as the Astro dev toolbar's.
    expect(await page.evaluate(() => document.querySelectorAll('h1').length), `${path}: exactly one h1`).toBe(1)
    // Titles and descriptions are written in Studio, so check what the code guarantees, not the text:
    // «Page – Site» only when it fits (src/lib/seo.ts → pageTitle), a description cut to 160 characters.
    const title = await page.title()
    expect(title.trim().length, `${path}: title`).toBeGreaterThan(0)
    if (title.includes(' – ')) expect(title.length, `${path}: title «${title}»`).toBeLessThanOrEqual(TITLE_MAX)

    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description?.length ?? 0, `${path}: meta description`).toBeLessThanOrEqual(160)

    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
    expect(new URL(canonical!).pathname, `${path}: canonical`).toBe(path)

    for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) {
      expect(() => JSON.parse(json), `${path}: JSON-LD`).not.toThrow()
    }
  }
})

test('unknown pages return 404', async ({request}) => {
  expect((await request.get('/finnes-ikke')).status()).toBe(404)
  expect((await request.get('/behandlinger/finnes-ikke')).status()).toBe(404)
})

test('robots.txt links to the sitemap or closes the preview', async ({request}) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots.includes('Sitemap:') || robots.includes('Disallow: /\n')).toBe(true)
})
