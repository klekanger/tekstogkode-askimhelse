import {defineQuery} from 'groq'

/**
 * All GROQ queries live here so TypeGen can generate result types for them.
 * Run `pnpm typegen` from the repo root after changing a query or the schema.
 */

const imageFields = /* groq */ `
  ...,
  asset->{_id, url, metadata {lqip, dimensions}}
`

const seoFields = /* groq */ `
  seo {title, description, image {${imageFields}}}
`

/** Everything the shared layout needs: header, footer, «Bestill time» chooser and <head>. */
export const LAYOUT_QUERY = defineQuery(`{
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {
    title,
    description,
    phone,
    email,
    address,
    facebookUrl,
    instagramUrl,
    mapsUrl,
    geo,
    openingHours[] {_key, days, opens, closes},
    paymentMethods,
    defaultShareImage {${imageFields}}
  },
  "treatments": *[_type == "treatment" && visible != false && defined(slug.current)] | order(sortOrder asc) {
    _id, name, "slug": slug.current
  },
  "practitioners": *[_type == "employee" && visible != false && defined(bookingUrl)] | order(sortOrder asc) {
    _id, name, role, professions, bookingUrl, image {${imageFields}}
  },
  "courses": *[_type == "course" && visible != false] | order(sortOrder asc) {
    _id, title, "slug": slug.current, sessions[] {_key, schedule, startDate, fullyBooked, "instructor": instructor->name}
  },
  "showConditions": *[_type == "conditionsPage" && _id == "conditionsPage"][0].showInMenu == true,
  "news": *[_type == "newsPage" && _id == "newsPage"][0] {showInMenu, name}
}`)

/**
 * A visible article of a known kind (src/lib/news.ts → ARTICLE_KINDS), so every list agrees with /aktuelt's filters.
 * Imported or API-made articles can lack `kind`, which Studio otherwise requires.
 */
const articleBase = /* groq */ `_type == "article" && visible != false && defined(slug.current) && kind in ["nyhet", "fagartikkel"]`

/**
 * Published, visible articles whose date has come. Shared by every list of articles.
 * `$now` rather than now(): loadQuery fills it in (src/sanity/lib/load-query.ts).
 */
const articleFilter = /* groq */ `${articleBase} && publishedAt <= $now`

/** An article's word count, for its reading time (src/lib/news.ts → readingMinutes). */
const wordCount = /* groq */ `"wordCount": length(string::split(pt::text(body), " "))`

/** Card fields for an article. */
const articleCardFields = /* groq */ `
  title, "slug": slug.current, kind, publishedAt, excerpt, image {${imageFields}},
  "author": author->{name, role, image {${imageFields}}},
  ${wordCount}
`

/** Card fields shared by the front page and /behandlinger. */
const treatmentCardFields = /* groq */ `
  _id, name, "slug": slug.current, summary, image {${imageFields}},
  "excerpt": pt::text(body[style == "normal"][0...2]),
  "practitionerCount": count(practitioners[@->visible != false])
`

export const HOME_QUERY = defineQuery(`{
  "page": *[_type == "homePage" && _id == "homePage"][0] {
    hero {eyebrow, heading, text, points, image {${imageFields}}},
    highlight {heading, text, note, image {${imageFields}}},
    "sections": sections[].section,
    coursesIntro,
    closingText,
    ${seoFields}
  },
  "treatments": *[_type == "treatment" && visible != false && defined(slug.current)] | order(sortOrder asc) {
    ${treatmentCardFields}
  },
  "about": *[_type == "aboutPage" && _id == "aboutPage"][0] {heading},
  "employees": *[_type == "employee" && visible != false] | order(sortOrder asc) {
    _id, name, "slug": slug.current, role, image {${imageFields}}
  },
  "courses": *[_type == "course" && visible != false] | order(sortOrder asc) {
    _id, title, "slug": slug.current, duration, price, signupUrl,
    "summary": coalesce(summary, pt::text(body[style == "normal"][0])),
    sessions[] {_key, schedule, startDate, startNote, fullyBooked, "instructor": instructor->name}
  },
  "contact": *[_type == "siteSettings" && _id == "siteSettings"][0] {
    phone, email, address, mapsUrl, mapImage {${imageFields}}, mapCredit, openingHours[] {_key, days, opens, closes}
  },
  "news": *[_type == "newsPage" && _id == "newsPage"][0] {showInMenu, name, frontPageIntro},
  "articles": *[${articleFilter}] | order(publishedAt desc) [0...4] {
    ${articleCardFields}
  }
}`)

export const ABOUT_QUERY = defineQuery(`{
  "page": *[_type == "aboutPage" && _id == "aboutPage"][0] {
    heading, summary, body, image {${imageFields}}, foundedYear, staffHeading,
    principles[] {_key, title, text},
    recruitment {heading, text, link {label, url}},
    ${seoFields}
  },
  "employees": *[_type == "employee" && visible != false] | order(sortOrder asc) {
    _id, name, "slug": slug.current, role, shortBio, bio, phone, email, bookingUrl, image {${imageFields}}
  },
  "treatmentCount": count(*[_type == "treatment" && visible != false && defined(slug.current)])
}`)

export const TREATMENTS_QUERY = defineQuery(`{
  "page": *[_type == "treatmentsPage" && _id == "treatmentsPage"][0] {
    heading, introHeading, intro, ${seoFields}
  },
  "treatments": *[_type == "treatment" && visible != false && defined(slug.current)] | order(sortOrder asc) {
    ${treatmentCardFields}
  }
}`)

export const TREATMENT_QUERY = defineQuery(`{
  "treatment": *[_type == "treatment" && slug.current == $slug && visible != false][0] {
    _id, name, "slug": slug.current, profession, summary, body, image {${imageFields}},
    faq[] {_key, question, answer},
    "practitioners": practitioners[@->visible != false]->{
      _id, name, "slug": slug.current, role, professions, bookingUrl, image {${imageFields}}
    },
    ${seoFields}
  },
  "priceGroups": *[_type == "priceList" && _id == "priceList"][0].groups[treatment->slug.current == $slug] {
    _key, title, subtitle, items[] {_key, label, price, note}
  },
  "others": *[_type == "treatment" && visible != false && defined(slug.current) && slug.current != $slug] | order(sortOrder asc) {
    _id, name, "slug": slug.current
  }
}`)

/** /symptomer. `showInMenu` also decides whether visitors may see the pages at all (see `src/lib/conditions.ts`). */
export const CONDITIONS_QUERY = defineQuery(`{
  "page": *[_type == "conditionsPage" && _id == "conditionsPage"][0] {
    showInMenu, heading, intro, unsure {heading, text}, ${seoFields}
  },
  "conditions": *[_type == "condition" && visible != false && defined(slug.current)] | order(sortOrder asc, name asc) {
    _id, name, "slug": slug.current, area, summary,
    "treatments": treatments[item->visible != false].item->{_id, "name": coalesce(name, title)}
  },
  "phone": *[_type == "siteSettings" && _id == "siteSettings"][0].phone
}`)

export const CONDITION_QUERY = defineQuery(`{
  "page": *[_type == "conditionsPage" && _id == "conditionsPage"][0] {showInMenu, helpText},
  "condition": *[_type == "condition" && slug.current == $slug && visible != false][0] {
    _id, name, "slug": slug.current, area, summary, image {${imageFields}}, body, selfCare, warningSigns,
    helpHeading, treatmentsIntro,
    "treatments": treatments[item->visible != false] {
      _key, text,
      "item": item->{
        _type, _id, "name": coalesce(name, title), "slug": slug.current, summary, profession,
        "excerpt": pt::text(body[style == "normal"][0]),
        "practitioners": practitioners[@->visible != false]->{_id, professions}
      }
    },
    "related": related[@->visible != false && defined(@->slug.current)]->{_id, name, "slug": slug.current},
    ${seoFields}
  },
  "phone": *[_type == "siteSettings" && _id == "siteSettings"][0].phone
}`)

/** /aktuelt. `$kind` («nyhet», «fagartikkel» or null for all) filters on type; `$start` and `$end` pick the page. */
export const NEWS_QUERY = defineQuery(`{
  "page": *[_type == "newsPage" && _id == "newsPage"][0] {showInMenu, name, intro, ${seoFields}},
  "articles": *[${articleFilter} && ($kind == null || kind == $kind)] | order(publishedAt desc) [$start...$end] {
    ${articleCardFields}
  },
  "counts": {
    "nyhet": count(*[${articleFilter} && kind == "nyhet"]),
    "fagartikkel": count(*[${articleFilter} && kind == "fagartikkel"])
  }
}`)

/** One article. Preview shows unpublished dates too, so editors can check a scheduled article. */
export const ARTICLE_QUERY = defineQuery(`{
  "page": *[_type == "newsPage" && _id == "newsPage"][0] {showInMenu, name},
  "showConditions": *[_type == "conditionsPage" && _id == "conditionsPage"][0].showInMenu == true,
  "article": *[${articleBase} && slug.current == $slug][0] {
    _id, _updatedAt, title, "slug": slug.current, kind, publishedAt, excerpt, image {${imageFields}}, imageCaption,
    body[] {..., _type == "image" => {${imageFields}}},
    ${wordCount},
    "author": author->{name, "slug": slug.current, role, shortBio, bookingUrl, visible, image {${imageFields}}},
    "readMore": readMore->{_type, visible, "name": coalesce(name, title), "slug": slug.current},
    "related": related[]->[${articleFilter}]{${articleCardFields}},
    ${seoFields}
  },
  "latest": *[${articleFilter} && slug.current != $slug] | order(publishedAt desc) [0...3] {
    ${articleCardFields}
  }
}`)

export const PRICES_QUERY = defineQuery(`{
  "page": *[_type == "priceList" && _id == "priceList"][0] {
    heading, intro, points, footnote,
    groups[] {
      _key, title, subtitle,
      items[] {_key, label, price, note},
      treatment->{
        name, "slug": slug.current, profession,
        "practitioners": practitioners[@->visible != false]->{name, professions}
      }
    },
    ${seoFields}
  },
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {
    phone, email, cancellationPolicy, paymentMethods
  }
}`)

export const COURSES_QUERY = defineQuery(`{
  "intro": *[_type == "homePage" && _id == "homePage"][0].coursesIntro,
  "courses": *[_type == "course" && visible != false] | order(sortOrder asc) {
    _id, title, "slug": slug.current, duration, price, body, signupUrl,
    sessions[] {_key, schedule, startDate, startNote, fullyBooked, instructor->{_id, name, "slug": slug.current, phone, email}}
  }
}`)

/** What the course signup needs, read fresh on the server so a full group or a removed course can't slip through. */
export const COURSE_SIGNUP_QUERY = defineQuery(`{
  "course": *[_type == "course" && _id == $id && visible != false][0] {
    _id, title, "slug": slug.current, signupUrl,
    "recipient": coalesce(signupEmail, *[_type == "siteSettings" && _id == "siteSettings"][0].email),
    sessions[] {_key, schedule, startDate, startNote, fullyBooked, instructor->{name}}
  },
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {title, phone, email, address}
}`)

export const CONTACT_QUERY = defineQuery(`{
  "page": *[_type == "contactPage" && _id == "contactPage"][0] {
    heading, intro, showMap, showStaffPhones, ${seoFields}
  },
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {
    phone, email, address, mapsUrl, mapImage {${imageFields}}, mapCredit, facebookUrl, instagramUrl,
    openingHours[] {_key, days, opens, closes}
  },
  "employees": *[_type == "employee" && visible != false && (defined(phone) || defined(email))] | order(sortOrder asc) {
    _id, name, "slug": slug.current, role, phone, email
  }
}`)

export const PAGE_QUERY = defineQuery(`
  *[_type == "page" && slug.current == $slug][0] {
    _id, title, body, ${seoFields}
  }
`)

export const PRIVACY_QUERY = defineQuery(`{
  "page": *[_type == "page" && slug.current == "personvern"][0] {_id, title, body, ${seoFields}},
  "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {title, phone, email, address},
  "bookingUrls": *[_type == "employee" && visible != false && defined(bookingUrl)].bookingUrl
}`)

/** Everything with its own URL, for /sitemap.xml. */
export const SITEMAP_QUERY = defineQuery(`{
  "singletons": *[_id in ["homePage", "treatmentsPage", "priceList", "aboutPage", "contactPage"]] {_id, _updatedAt},
  "treatments": *[_type == "treatment" && visible != false && defined(slug.current)] {"slug": slug.current, _updatedAt},
  "courses": *[_type == "course" && visible != false] {_updatedAt},
  "pages": *[_type == "page" && defined(slug.current)] {"slug": slug.current, _updatedAt},
  "conditionsPage": *[_type == "conditionsPage" && _id == "conditionsPage"][0] {showInMenu, _updatedAt},
  "conditions": *[_type == "condition" && visible != false && defined(slug.current)] {"slug": slug.current, _updatedAt},
  "newsPage": *[_type == "newsPage" && _id == "newsPage"][0] {showInMenu, _updatedAt},
  "articles": *[${articleFilter}] {"slug": slug.current, _updatedAt}
}`)
