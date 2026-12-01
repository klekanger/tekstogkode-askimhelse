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
    {route: '/:slug', filter: `_type == "page" && slug.current == $slug`},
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
          {title: doc?.title ?? 'Behandling', href: `/behandlinger#${doc?.slug}`},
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
        locations: [{title: doc?.title ?? 'Kurs', href: `/kurs#${doc?.slug}`}],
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
