/**
 * JSON-LD for search engines (docs/standards.md → SEO). Builders return plain objects;
 * `JsonLd.astro` cleans stega encoding and prints them.
 *
 * Every page has the clinic (`MedicalClinic`) with a stable `@id`, so other nodes can point to it.
 */

const SCHEMA = 'https://schema.org'

export interface ClinicSettings {
  title?: string | null
  description?: string | null
  phone?: string | null
  email?: string | null
  address?: {street?: string | null; postalCode?: string | null; city?: string | null} | null
  geo?: {lat?: number | null; lng?: number | null} | null
  mapsUrl?: string | null
  facebookUrl?: string | null
  instagramUrl?: string | null
  openingHours?: {days?: string[] | null; opens?: string | null; closes?: string | null}[] | null
  paymentMethods?: string[] | null
}

type Json = Record<string, unknown>

export const clinicId = (site: URL) => new URL('/#clinic', site).href

/** Drops empty values, so optional fields don't print as null or []. */
function compact<T extends Json>(object: T): T {
  return Object.fromEntries(
    Object.entries(object).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0)),
  ) as T
}

/** «69 88 07 00» → «+47 69 88 07 00». */
function phoneNumber(phone: string | null | undefined): string | undefined {
  if (!phone) return undefined
  const digits = phone.replace(/[^\d+]/g, '')
  return digits.startsWith('+') || digits.length !== 8 ? phone : `+47 ${phone.trim()}`
}

export function clinic(settings: ClinicSettings | null | undefined, site: URL, image?: string): Json {
  const s = settings ?? {}
  return compact({
    '@context': SCHEMA,
    '@type': 'MedicalClinic',
    '@id': clinicId(site),
    name: s.title || 'Askim Helse',
    description: s.description,
    url: new URL('/', site).href,
    image,
    logo: new URL('/favicon.svg', site).href,
    telephone: phoneNumber(s.phone),
    email: s.email,
    address: s.address?.street
      ? {
          '@type': 'PostalAddress',
          streetAddress: s.address.street,
          postalCode: s.address.postalCode,
          addressLocality: s.address.city,
          addressCountry: 'NO',
        }
      : undefined,
    geo: s.geo?.lat != null && s.geo.lng != null ? {'@type': 'GeoCoordinates', latitude: s.geo.lat, longitude: s.geo.lng} : undefined,
    hasMap: s.mapsUrl,
    openingHoursSpecification: (s.openingHours ?? [])
      .filter((row) => row.days?.length && row.opens && row.closes)
      .map((row) => ({'@type': 'OpeningHoursSpecification', dayOfWeek: row.days, opens: row.opens, closes: row.closes})),
    paymentAccepted: s.paymentMethods?.length ? s.paymentMethods.join(', ') : undefined,
    sameAs: [s.facebookUrl, s.instagramUrl].filter(Boolean),
  })
}

export function breadcrumbs(items: {label: string; href?: string}[], site: URL, current: URL): Json {
  return {
    '@context': SCHEMA,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: new URL(item.href ?? current.pathname, site).href,
    })),
  }
}

export interface TreatmentData {
  name: string
  description?: string | null
  url: URL
  image?: string
  prices: {label: string; price: number}[]
}

/** A treatment as a service the clinic provides, with its prices as offers. */
export function treatment(t: TreatmentData, site: URL): Json {
  return compact({
    '@context': SCHEMA,
    '@type': 'Service',
    name: t.name,
    description: t.description,
    url: t.url.href,
    image: t.image,
    serviceType: t.name,
    provider: {'@id': clinicId(site)},
    areaServed: 'Indre Østfold',
    offers: t.prices.map((p) => ({
      '@type': 'Offer',
      name: p.label,
      price: p.price,
      priceCurrency: 'NOK',
    })),
  })
}

export interface ConditionData {
  name: string
  description?: string | null
  url: URL
  image?: string
  treatments: string[]
}

/** A condition page: the page is about the condition, and names the treatments the clinic offers for it. */
export function condition(c: ConditionData, site: URL): Json {
  return compact({
    '@context': SCHEMA,
    '@type': 'MedicalWebPage',
    url: c.url.href,
    name: c.name,
    description: c.description,
    image: c.image,
    inLanguage: 'nb',
    publisher: {'@id': clinicId(site)},
    about: compact({
      '@type': 'MedicalCondition',
      name: c.name,
      description: c.description,
      possibleTreatment: c.treatments.map((name) => ({'@type': 'MedicalTherapy', name})),
    }),
  })
}

export function faq(items: {question: string; answer: string}[]): Json {
  return {
    '@context': SCHEMA,
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {'@type': 'Answer', text: item.answer},
    })),
  }
}

export interface PersonData {
  name: string
  role?: string | null
  description?: string | null
  url: URL
  image?: string
  telephone?: string | null
  email?: string | null
}

export function person(p: PersonData, site: URL): Json {
  return compact({
    '@context': SCHEMA,
    '@type': 'Person',
    '@id': p.url.href,
    name: p.name,
    jobTitle: p.role,
    description: p.description,
    url: p.url.href,
    image: p.image,
    telephone: phoneNumber(p.telephone),
    email: p.email,
    worksFor: {'@id': clinicId(site)},
  })
}

export interface CourseData {
  name: string
  description?: string | null
  url: URL
  price?: number | null
  duration?: string | null
  sessions: {schedule?: string | null; startDate?: string | null; instructor?: string | null; fullyBooked?: boolean | null}[]
}

/** A course with one `CourseInstance` per group. Groups without a start date have no `startDate`. */
export function course(c: CourseData, site: URL): Json {
  return compact({
    '@context': SCHEMA,
    '@type': 'Course',
    name: c.name,
    description: c.description,
    url: c.url.href,
    provider: {'@id': clinicId(site)},
    inLanguage: 'nb',
    offers:
      c.price != null
        ? {'@type': 'Offer', price: c.price, priceCurrency: 'NOK', category: 'Paid'}
        : undefined,
    hasCourseInstance: c.sessions.map((s) =>
      compact({
        '@type': 'CourseInstance',
        courseMode: 'Onsite',
        location: {'@id': clinicId(site)},
        startDate: s.startDate,
        courseSchedule: s.schedule ? {'@type': 'Schedule', description: s.schedule} : undefined,
        instructor: s.instructor ? {'@type': 'Person', name: s.instructor} : undefined,
        description: [c.duration, s.schedule, s.fullyBooked && 'Fullbooket'].filter(Boolean).join(' · ') || undefined,
      }),
    ),
  })
}

export interface ArticleData {
  kind: string
  title: string
  description?: string | null
  url: URL
  image?: string
  datePublished: string
  dateModified?: string | null
  author?: {name: string; url: URL} | null
}

/** A news item (`NewsArticle`) or an article by a practitioner (`Article`). Without an author, the clinic wrote it. */
export function article(a: ArticleData, site: URL): Json {
  return compact({
    '@context': SCHEMA,
    '@type': a.kind === 'fagartikkel' ? 'Article' : 'NewsArticle',
    headline: a.title,
    description: a.description,
    url: a.url.href,
    mainEntityOfPage: a.url.href,
    image: a.image,
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    inLanguage: 'nb',
    author: a.author ? {'@type': 'Person', '@id': a.author.url.href, name: a.author.name, url: a.author.url.href} : {'@id': clinicId(site)},
    publisher: {'@id': clinicId(site)},
  })
}
