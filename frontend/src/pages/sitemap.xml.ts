import type {APIRoute} from 'astro'
import {articleHref, NEWS_PATH} from '../lib/news'
import {loadQuery} from '../sanity/lib/load-query'
import {SITEMAP_QUERY} from '../sanity/lib/queries'
import type {SITEMAP_QUERY_RESULT} from '../sanity/sanity.types'

/** The routes with fixed paths, and the singleton (or documents) each one's content comes from. */
const FIXED = [
  {path: '/', source: 'homePage'},
  {path: '/behandlinger', source: 'treatmentsPage'},
  {path: '/kurs', source: 'courses'},
  {path: '/priser', source: 'priceList'},
  {path: '/om-oss', source: 'aboutPage'},
  {path: '/kontakt-oss', source: 'contactPage'},
  {path: '/personvern', source: 'personvern'},
] as const

/** Studio pages that `vercel.json` redirects elsewhere, so they don't belong in the sitemap. */
const REDIRECTED = new Set(['vare-retningslinjer-for-informasjonskapsler'])

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Published content only: the sitemap is the same for everyone and cached like a page. */
export const GET: APIRoute = async ({site, url}) => {
  const base = site ?? new URL(url.origin)
  const {data} = await loadQuery<SITEMAP_QUERY_RESULT>({query: SITEMAP_QUERY})

  const latest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1)
  const updated: Record<string, string | undefined> = Object.fromEntries(data.singletons.map((s) => [s._id, s._updatedAt]))
  updated.courses = latest(data.courses.map((c) => c._updatedAt))
  updated.personvern = data.pages.find((p) => p.slug === 'personvern')?._updatedAt

  const entries = [
    ...FIXED.map((route) => ({path: route.path, lastmod: updated[route.source]})),
    ...data.treatments.map((t) => ({path: `/behandlinger/${t.slug}`, lastmod: t._updatedAt})),
    // Symptomer are listed only once the clinic has switched them on (src/lib/conditions.ts).
    ...(data.conditionsPage?.showInMenu
      ? [
          {path: '/symptomer', lastmod: latest([data.conditionsPage._updatedAt, ...data.conditions.map((c) => c._updatedAt)])},
          ...data.conditions.map((c) => ({path: `/symptomer/${c.slug}`, lastmod: c._updatedAt})),
        ]
      : []),
    // So is Aktuelt (src/lib/news.ts). Only page 1 of the list: the rest is reached from there.
    ...(data.newsPage?.showInMenu
      ? [
          {path: NEWS_PATH, lastmod: latest([data.newsPage._updatedAt, ...data.articles.map((a) => a._updatedAt)])},
          ...data.articles.map((a) => ({path: articleHref(a.slug), lastmod: a._updatedAt})),
        ]
      : []),
    ...data.pages.filter((p) => p.slug !== 'personvern' && !REDIRECTED.has(p.slug)).map((p) => ({path: `/${p.slug}`, lastmod: p._updatedAt})),
  ]

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(({path, lastmod}) =>
      [
        '  <url>',
        `    <loc>${escape(new URL(path, base).href)}</loc>`,
        lastmod ? `    <lastmod>${lastmod.slice(0, 10)}</lastmod>` : '',
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n'),
    ),
    '</urlset>',
    '',
  ].join('\n')

  return new Response(body, {headers: {'Content-Type': 'application/xml; charset=utf-8'}})
}
