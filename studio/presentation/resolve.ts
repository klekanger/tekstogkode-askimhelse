import {defineDocuments, defineLocations, type PresentationPluginOptions} from 'sanity/presentation'

/**
 * Maps documents to frontend URLs for the Presentation Tool.
 *
 * Contract: every href here must match a route in `frontend/src/pages/`.
 * The URLs are kept identical to the old WordPress site to preserve SEO.
 */

const home = {title: 'Forside', href: '/'}

export const resolve: PresentationPluginOptions['resolve'] = {
  // Which document to open when the preview navigates to a URL
  mainDocuments: defineDocuments([
    {route: '/', filter: `_type == "homePage" && _id == "homePage"`},
    {route: '/om-oss', filter: `_type == "aboutPage" && _id == "aboutPage"`},
    {route: '/behandlinger', filter: `_type == "treatmentsPage" && _id == "treatmentsPage"`},
    {route: '/priser', filter: `_type == "priceList" && _id == "priceList"`},
    {route: '/kontakt-oss', filter: `_type == "contactPage" && _id == "contactPage"`},
    {route: '/behandlinger/:slug', filter: `_type == "treatment" && slug.current == $slug`},
    {route: '/symptomer', filter: `_type == "conditionsPage" && _id == "conditionsPage"`},
    {route: '/symptomer/:slug', filter: `_type == "condition" && slug.current == $slug`},
    {route: '/aktuelt', filter: `_type == "newsPage" && _id == "newsPage"`},
    {route: '/aktuelt/:slug', filter: `_type == "article" && slug.current == $slug`},
    // Routes like /kurs and /personvern have no page document of their own (or not yet).
    // The Presentation Tool crashes when this query returns null, so fall back to the settings.
    {
      route: '/:slug',
      filter: `(_type == "page" && slug.current == $slug) || (_type == "siteSettings" && _id == "siteSettings" && count(*[_type == "page" && slug.current == $slug]) == 0)`,
    },
  ]),

  // Where each document appears on the site
  locations: {
    homePage: defineLocations({message: 'Vises på forsiden', locations: [home]}),
    siteSettings: defineLocations({
      message: 'Brukes på alle sider (topp og bunn)',
      locations: [home, {title: 'Kontakt oss', href: '/kontakt-oss'}],
    }),
    aboutPage: defineLocations({
      locations: [{title: 'Om oss', href: '/om-oss'}, home],
    }),
    treatmentsPage: defineLocations({
      locations: [{title: 'Behandlinger', href: '/behandlinger'}, home],
    }),
    treatment: defineLocations({
      select: {title: 'name', slug: 'slug.current'},
      resolve: (doc) => ({
        locations: [
          {title: doc?.title ?? 'Behandling', href: doc?.slug ? `/behandlinger/${doc.slug}` : '/behandlinger'},
          home,
        ],
      }),
    }),
    employee: defineLocations({
      select: {title: 'name'},
      resolve: (doc) => ({
        locations: [
          {title: doc?.title ?? 'Ansatt', href: '/om-oss'},
          {title: 'Kontakt oss', href: '/kontakt-oss'},
        ],
      }),
    }),
    course: defineLocations({
      select: {title: 'title', slug: 'slug.current'},
      resolve: (doc) => ({
        locations: [{title: doc?.title ?? 'Kurs', href: doc?.slug ? `/kurs#${doc.slug}` : '/kurs'}],
      }),
    }),
    conditionsPage: defineLocations({locations: [{title: 'Symptomer', href: '/symptomer'}]}),
    condition: defineLocations({
      select: {title: 'name', slug: 'slug.current'},
      resolve: (doc) => ({
        locations: [
          {title: doc?.title ?? 'Symptom', href: doc?.slug ? `/symptomer/${doc.slug}` : '/symptomer'},
          {title: 'Symptomer', href: '/symptomer'},
        ],
      }),
    }),
    newsPage: defineLocations({locations: [{title: 'Aktuelt', href: '/aktuelt'}, home]}),
    article: defineLocations({
      select: {title: 'title', slug: 'slug.current'},
      resolve: (doc) => ({
        locations: [
          {title: doc?.title ?? 'Artikkel', href: doc?.slug ? `/aktuelt/${doc.slug}` : '/aktuelt'},
          {title: 'Aktuelt', href: '/aktuelt'},
          home,
        ],
      }),
    }),
    priceList: defineLocations({locations: [{title: 'Priser', href: '/priser'}]}),
    contactPage: defineLocations({locations: [{title: 'Kontakt oss', href: '/kontakt-oss'}]}),
    page: defineLocations({
      select: {title: 'title', slug: 'slug.current'},
      resolve: (doc) => ({
        locations: doc?.slug ? [{title: doc.title ?? 'Side', href: `/${doc.slug}`}] : [],
      }),
    }),
  },
}
