/**
 * Exports the content of askimhelse.no (WordPress) to an NDJSON file that can be
 * imported into Sanity with `sanity dataset import`.
 *
 * Sources:
 *  - The rendered site (HTML). The Home, About and Treatments pages keep their content
 *    in the `ostfoldbadet` theme, not in the WordPress editor, so the REST API returns nothing.
 *  - The REST API, for the page list, Yoast SEO data and the media library.
 *
 * Usage:
 *   node migration/export-wordpress.ts                 # uses the cache in migration/.cache
 *   node migration/export-wordpress.ts --refresh       # fetches everything again
 *   node migration/export-wordpress.ts --source=https://copy.example.com
 *
 * Output: migration/out/askimhelse.ndjson, askimhelse.json (readable) and report.md
 *
 * Document fields are Norwegian content; code, comments and the report are English.
 */
import * as cheerio from 'cheerio'
import type {Cheerio, CheerioAPI} from 'cheerio'
import type {AnyNode, Element} from 'domhandler'
import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {createFetcher} from './lib/fetch.ts'
import {type Block, blocksToPlainText, htmlToBlocks, key} from './lib/portable-text.ts'

const {values: args} = parseArgs({
  options: {
    source: {type: 'string', default: 'https://askimhelse.no'},
    refresh: {type: 'boolean', default: false},
  },
})

const BASE = args.source!.replace(/\/$/, '')
const OUT_DIR = path.join(import.meta.dirname, 'out')
const http = createFetcher({cacheDir: path.join(import.meta.dirname, '.cache'), refresh: args.refresh!})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Doc = {_id: string; _type: string; [field: string]: unknown}
type SanityImage = {_type: 'image'; _sanityAsset: string; alt?: string}
type Ref = {_type: 'reference'; _ref: string; _key?: string}

const docs: Doc[] = []
const warnings: string[] = []
const warn = (msg: string) => {
  warnings.push(msg)
  console.warn(`  ⚠ ${msg}`)
}

const clean = (s?: string | null) => (s ?? '').replace(/\s+/g, ' ').trim()
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const slug = (s: string) => ({_type: 'slug', current: slugify(s)})
const ref = (id: string, withKey = false): Ref => ({_type: 'reference', _ref: id, ...(withKey ? {_key: key()} : {})})
/** First name without accents, to match "Marlen" with "Marlén Torp Lilleng". */
const firstName = (name: string) => slugify(name.split(/\s+/)[0])
const absolute = (url: string) => new URL(url, BASE + '/').href

async function loadPage(pathname: string): Promise<CheerioAPI> {
  const $ = cheerio.load(await http.text(`${BASE}/${pathname}`))
  $('noscript, script, style').remove()
  return $
}

// ---------------------------------------------------------------------------
// Images: find the original file in the media library instead of thumbnails (-224x224)
// ---------------------------------------------------------------------------

type WpMedia = {source_url: string; alt_text: string}
const media = await http.json<WpMedia[]>(`${BASE}/wp-json/wp/v2/media?per_page=100&_fields=source_url,alt_text`)
const mediaByUrl = new Map(media.map((m) => [m.source_url, m]))
const usedMedia = new Set<string>()

function originalUrl(url: string, srcset?: string): string {
  const stripped = url.replace(/-\d+x\d+(?=\.\w+$)/, '')
  if (mediaByUrl.has(stripped)) return stripped
  if (mediaByUrl.has(url)) return url
  if (srcset) {
    const largest = srcset
      .split(',')
      .map((part) => part.trim().split(/\s+/))
      .map(([u, w]) => ({u, w: parseInt(w ?? '0', 10)}))
      .sort((a, b) => b.w - a.w)[0]
    if (largest?.u) return largest.u
  }
  warn(`Could not find the original image for ${url}. Using the file as is.`)
  return url
}

function imageFromUrl(url: string, alt?: string): SanityImage {
  usedMedia.add(url)
  const altText = clean(alt) || clean(mediaByUrl.get(url)?.alt_text)
  return {_type: 'image', _sanityAsset: `image@${url}`, ...(altText ? {alt: altText} : {})}
}

function imageFromEl(img: Cheerio<Element>): SanityImage | undefined {
  const el = img.first()
  if (!el.length) return undefined
  const src = [el.attr('data-lazy-src'), el.attr('src')].find((s) => s && !s.startsWith('data:'))
  if (!src) return undefined
  return imageFromUrl(originalUrl(absolute(src), el.attr('data-lazy-srcset') ?? el.attr('srcset')), el.attr('alt'))
}

function imageFromBackground(el: Cheerio<Element>): SanityImage | undefined {
  const match = (el.attr('style') ?? '').match(/url\(['"]?([^'")]+)['"]?\)/)
  return match ? imageFromUrl(originalUrl(absolute(match[1]))) : undefined
}

// ---------------------------------------------------------------------------
// SEO from Yoast
// ---------------------------------------------------------------------------

type WpPage = {
  slug: string
  link: string
  title: {rendered: string}
  yoast_head_json?: {title?: string; description?: string; og_image?: {url: string}[]}
}
const site = await http.json<{name: string; description: string}>(`${BASE}/wp-json/`)
const wpPages = await http.json<WpPage[]>(
  `${BASE}/wp-json/wp/v2/pages?per_page=100&_fields=slug,link,title,yoast_head_json`,
)
const wpPageBySlug = new Map(wpPages.map((p) => [p.slug, p]))

function seoFor(wpSlug: string) {
  const yoast = wpPageBySlug.get(wpSlug)?.yoast_head_json
  if (!yoast) return undefined
  const pageTitle = cheerio.load(wpPageBySlug.get(wpSlug)!.title.rendered).text()
  // The Yoast default is "Page title - Site name". Only keep titles that were written by hand.
  const isDefaultTitle = !yoast.title || yoast.title === `${pageTitle} - ${site.name}` || yoast.title === site.name
  const seo = {
    _type: 'seo',
    ...(isDefaultTitle ? {} : {title: yoast.title}),
    ...(yoast.description ? {description: yoast.description} : {}),
  }
  return Object.keys(seo).length > 1 ? seo : undefined
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

console.log(`Fetching content from ${BASE}`)
const $home = await loadPage('')
const $about = await loadPage('om-oss')
const $treatments = await loadPage('behandlinger')
const $prices = await loadPage('priser')
const $courses = await loadPage('kurs')
const $contact = await loadPage('kontakt-oss')

// --- Site settings ---------------------------------------------------------
// Booking links by profession label ("Osteopat" → URL). Moved onto each practitioner below (ADR 0004).
const bookingLinks = new Map<string, string>()
{
  const mapsLink = $home('a[href*="google.com/maps"], a[href*="goo.gl/maps"]').first()
  const addressMatch = clean(mapsLink.text()).match(/^(.*?)\s+(\d{4})\s+(.+)$/)
  $home('a.icoLink2').each((_, a) => {
    const label = clean($home(a).text())
    const url = $home(a).attr('href')
    if (label && url && !bookingLinks.has(label)) bookingLinks.set(label, url)
  })
  if (!bookingLinks.size) warn('Found no booking links.')
  const byUrl = Map.groupBy(bookingLinks, ([, url]) => url)
  for (const [url, links] of byUrl) {
    if (links.length > 1) {
      warn(`The booking links ${links.map(([l]) => `"${l}"`).join(' and ')} point to the same URL (${url}). Is that correct?`)
    }
  }

  // Coordinates from the Maps link ("…!3d59.58!4d11.15" is the pin, "@59.58,11.15" the map centre)
  const mapsHref = mapsLink.attr('href') ?? ''
  const pin = mapsHref.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) ?? mapsHref.match(/@(-?[\d.]+),(-?[\d.]+)/)
  if (!pin) warn('Found no coordinates in the Google Maps link. Set the map position in Settings.')
  warn('The old site has no opening hours, cancellation policy or payment methods. Ask the clinic and fill them in under Settings.')

  docs.push({
    _id: 'siteSettings',
    _type: 'siteSettings',
    title: clean(site.name.split('|')[0]),
    description: clean(site.description),
    phone: clean($home('a[href^="tel:"]').first().text()),
    email: clean($home('a[href^="mailto:"]').first().text()),
    address: addressMatch
      ? {
          street: addressMatch[1],
          postalCode: addressMatch[2],
          city: addressMatch[3].charAt(0) + addressMatch[3].slice(1).toLowerCase(),
        }
      : undefined,
    mapsUrl: mapsLink.attr('href'),
    ...(pin ? {geo: {_type: 'geopoint', lat: Number(pin[1]), lng: Number(pin[2])}} : {}),
    facebookUrl: $home('a[href*="facebook.com"]').first().attr('href'),
  })

  const external = $home('#menu-main-menu a, .menu-item a')
    .toArray()
    .filter((a) => /^https?:/.test(a.attribs.href ?? '') && !a.attribs.href.startsWith(BASE))
  for (const a of external) {
    warn(`The menu item "${clean($home(a).text())}" links to ${a.attribs.href} (external site). Decide whether to keep it.`)
  }
}

// --- Employees (from the About page, compared with the home page) ------------------
type Employee = Doc & {name: string; role: string; bio: Block[]; professions: string[]; bookingUrl?: string}

/** Professions read from the role ("Osteopat og gruppetrening" → osteopat, trening). */
function professionsFromRole(role: string): string[] {
  const r = role.toLowerCase()
  return [
    /osteopat/.test(r) && 'osteopat',
    /naprapat/.test(r) && 'naprapat',
    /kognitiv/.test(r) && 'kognitiv-terapeut',
    /trening/.test(r) && 'trening',
  ].filter((p): p is string => Boolean(p))
}

/** The old site has one booking link per profession; give each practitioner the link for their main profession. */
function bookingUrlFor(professions: string[]): string | undefined {
  for (const p of professions) {
    const url = [...bookingLinks].find(([label]) => slugify(label).startsWith(p.slice(0, 6)))?.[1]
    if (url) return url
  }
}
/** The treatment's profession, which decides what «Bestill time» on its page opens. */
function professionForTreatment(name: string, practitioners: Employee[]): string | undefined {
  const fromName = professionsFromRole(name.replace(/terapi\b/i, 'terapeut').replace(/ati\b/i, 'at'))[0]
  if (fromName) return fromName
  const first = practitioners[0]?.professions[0]
  warn(`${name}: the profession was taken from the first practitioner (${first ?? 'none'}). Check «Fag» in the Studio.`)
  return first
}

const employees: Employee[] = []
{
  $about('.modal.modDesc').each((i, modal) => {
    const $m = $about(modal)
    const name = clean($m.find('.sc h4').first().text())
    if (!name) return
    const content = $m.find('.modal-content').first().clone()
    content.find('.fBox').remove()
    let bio = htmlToBlocks(content.contents())
    // The first paragraph is often "Telefon 482 17 261 / Epost x@y.no" – move it to dedicated fields
    const contactLines = bio.length ? blocksToPlainText([bio[0]]).split('\n') : []
    const isContactBlock =
      contactLines.length > 0 && contactLines.every((l) => /^\s*(telefon|tlf|e-?post)\b/i.test(l))
    const contactText = isContactBlock ? contactLines.join('\n') : ''
    if (isContactBlock) bio = bio.slice(1)
    const phone = contactText.match(/(?:telefon|tlf)\.?:?\s*([\d ]{8,})/i)?.[1]?.trim()
    const email = contactText.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0]
    const bioText = blocksToPlainText(bio)
    const role = clean($m.find('.sc h5').first().text())
    const professions = professionsFromRole(role)
    if (!professions.length) warn(`${name}: could not tell the profession from the role "${role}". Set it in the Studio.`)
    const bookingUrl = bookingUrlFor(professions)
    employees.push({
      _id: `employee-${slugify(name)}`,
      _type: 'employee',
      name,
      slug: slug(name),
      role,
      professions,
      ...(bookingUrl ? {bookingUrl} : {}),
      image: imageFromEl($m.find('.fBox img')),
      bio,
      ...(phone ? {phone} : {}),
      ...(email ? {email} : {}),
      visible: true,
      sortOrder: (i + 1) * 10,
    })
    if (/telefon|tlf|epost|e-post|@/i.test(bioText)) {
      warn(`${name}: the bio still contains contact details. Move them to the phone/email fields.`)
    }
  })

  // The home page has its own copies of the same profiles, with h4 = role and p = name
  $home('.slick-carousel .item').each((_, item) => {
    const role = clean($home(item).find('h4').first().text())
    const name = clean($home(item).find('p').first().text())
    const match = employees.find((e) => firstName(e.name) === firstName(name))
    if (!match) warn(`The home page shows "${name}", who is not on the About page.`)
    else if (match.role.toLowerCase() !== role.toLowerCase()) {
      warn(`${match.name} has the role "${match.role}" on the About page but "${role}" on the home page. Using "${match.role}".`)
    }
  })

  // Phone numbers from the Contact page ("Silje 482 17 261")
  const contactText = blocksToPlainText(htmlToBlocks($contact('.wpb-content-wrapper').contents()))
  for (const [, who, number] of contactText.matchAll(/([A-ZÆØÅ][a-zæøåé]+)[:\s]+((?:\d{2,3} ?){3,4})/g)) {
    const e = employees.find((x) => firstName(x.name) === firstName(who))
    if (e && !e.phone) e.phone = number.trim()
  }
  // Email addresses from the Courses page ("marlen@askimhelse.no")
  const courseText = $courses('.wpb-content-wrapper').text()
  for (const [address, local] of courseText.matchAll(/([\w.-]+)@askimhelse\.no/g)) {
    const e = employees.find((x) => firstName(x.name) === slugify(local))
    if (e && !e.email) e.email = address
  }
  for (const e of employees) if (!e.phone) warn(`No phone number found for ${e.name}.`)
  for (const e of employees) {
    if (e.bookingUrl) warn(`${e.name}: booking link set to ${e.bookingUrl} from the old «${e.professions[0]}» link. Confirm it is their own.`)
    else warn(`${e.name}: no booking link found. Add it in the Studio before publishing changes.`)
  }
  const massorUrl = [...bookingLinks].find(([label]) => /mass/i.test(label))
  if (massorUrl) warn(`The booking link "${massorUrl[0]}" (${massorUrl[1]}) has no practitioner and was not carried over.`)
  warn('No practitioner has a short presentation (shortBio) yet. Write them for the «Om oss» cards.')
  docs.push(...employees)
}

// --- Treatments -----------------------------------------------------------
{
  const intro = $treatments('section.tjenester .box1').first()
  docs.push({
    _id: 'treatmentsPage',
    _type: 'treatmentsPage',
    heading: clean($treatments('h1').first().text()) || 'Behandlinger',
    introHeading: clean(intro.children('h2').first().text()),
    intro: clean(intro.children('p').first().text()),
    seo: seoFor('behandlinger'),
  })

  const homeTreatments = new Map(
    $home('.faqItem')
      .toArray()
      .map((el) => [clean($home(el).find('h3, h4').first().text()), clean($home(el).find('.ans').first().text())]),
  )

  $treatments('.faqItem').each((i, item) => {
    const $item = $treatments(item)
    const name = clean($item.find('.faq-card h3, .faq-card h4').first().text())
    if (!name) return
    const answer = $item.find('.ans').first()
    const body = htmlToBlocks(answer.contents())

    // Guess practitioners: abbreviation in parentheses, otherwise the name without the trailing "i" (osteopati → osteopat)
    const abbreviation = name.match(/\(([^)]+)\)/)?.[1]
    const keyword = (abbreviation ?? name.replace(/i$/i, '').split(/\s+/)[0]).toLowerCase()
    let practitioners = employees.filter((e) => e.role.toLowerCase().includes(keyword))
    if (!practitioners.length) {
      practitioners = employees.filter((e) => blocksToPlainText(e.bio).toLowerCase().includes(keyword))
    }

    docs.push({
      _id: `treatment-${slugify(name)}`,
      _type: 'treatment',
      name,
      slug: slug(name),
      profession: professionForTreatment(name, practitioners),
      body,
      practitioners: practitioners.map((e) => ref(e._id, true)),
      visible: true,
      sortOrder: (i + 1) * 10,
    })

    const homeText = homeTreatments.get(name)
    if (homeText === undefined) warn(`The treatment "${name}" is not on the home page.`)
    else if (homeText !== clean(answer.text())) {
      warn(`The text about "${name}" differs between the home page and the Treatments page. Using the Treatments version.`)
    }
    homeTreatments.delete(name)
  })
  for (const name of homeTreatments.keys()) warn(`The treatment "${name}" is only on the home page and was not exported.`)
  warn('Practitioners were linked to treatments based on roles and bios. Check the links in the Studio.')
}

// --- Home page ---------------------------------------------------------------
{
  const slides = $home('.hjemSlide .item')
  if (slides.length > 1) warn(`The home page hero has ${slides.length} slides. Only the first was exported.`)
  const hero = slides.first()
  const doctor = $home('#doctor')

  docs.push({
    _id: 'homePage',
    _type: 'homePage',
    hero: {
      heading: clean(hero.find('h1').first().text()),
      text: clean(hero.find('.box1 p').not(':has(a.btn)').first().text()),
      image: imageFromEl(hero.find('img')),
    },
    highlight: {
      heading: clean(doctor.find('h2').first().text()),
      text: clean(doctor.find('.box3 p').first().text()),
      image: imageFromEl(doctor.find('img')),
    },
    closingText: clean($home('#secInfo .box_1 p').first().text()),
    seo: seoFor('hjem'),
  })
}

// --- About page ------------------------------------------------------------------
{
  const section = $about('#omoss')
  const textBox = section.find('.box1').first()
  const body = htmlToBlocks(textBox.contents())
  docs.push({
    _id: 'aboutPage',
    _type: 'aboutPage',
    heading: clean(section.find('h1').first().text()),
    summary: clean(textBox.find('p').first().text()),
    body,
    image: imageFromBackground(section.find('.imgShad').first()),
    staffHeading: clean($about('#osteopater h2').first().text()) || 'Våre ansatte',
    seo: seoFor('om-oss'),
  })

  const homeFirst = clean($home('#omoss .box1 p').first().text())
  const aboutFirst = clean(textBox.find('p').first().text())
  if (homeFirst && homeFirst !== aboutFirst) {
    warn(`The About text differs between the home page and the About page. Home: "${homeFirst.slice(0, 90)}…" About: "${aboutFirst.slice(0, 90)}…". Using the About version. Confirm who owns the clinic.`)
  }
}

// --- Prices ------------------------------------------------------------------
{
  type PriceGroup = {_type: 'priceGroup'; _key: string; title: string; items: unknown[]}
  const groups: PriceGroup[] = []
  const footnote: string[] = []
  $prices('.wpb-content-wrapper')
    .find('h1, h2, h3, h4, p')
    .each((_, el) => {
      const text = blocksToPlainText(htmlToBlocks($prices(el).contents()))
      if (!text) return
      if (/^h\d$/.test(el.name)) {
        groups.push({_type: 'priceGroup', _key: key(), title: text.replace(/:$/, ''), items: []})
        return
      }
      for (const line of text.split('\n').map(clean).filter(Boolean)) {
        const m = line.match(/^(.*?)[\s:]*(\d[\d .]*),-$/)
        const group = groups.at(-1)
        if (m && group) {
          group.items.push({_type: 'priceItem', _key: key(), label: clean(m[1]), price: Number(m[2].replace(/[ .]/g, ''))})
        } else {
          footnote.push(line)
          warn(`The price line "${line}" could not be parsed and was put in the footnote.`)
        }
      }
    })
  // Link each price group to its treatment by name ("Osteopat" → osteopati, "Treningstime …" → gruppetrening)
  const treatments = docs.filter((d) => d._type === 'treatment') as (Doc & {name: string})[]
  for (const g of groups as (PriceGroup & {treatment?: Ref})[]) {
    const stem = slugify(g.title).slice(0, 6)
    const t =
      treatments.find((t) => slugify(t.name).startsWith(stem)) ??
      (/trening/i.test(g.title) ? treatments.find((t) => /trening/i.test(t.name)) : undefined)
    if (t) g.treatment = ref(t._id)
    else warn(`The price group "${g.title}" matches no treatment. Link it in the Studio.`)
  }

  docs.push({
    _id: 'priceList',
    _type: 'priceList',
    heading: clean($prices('h1').first().text()) || 'Priser',
    groups,
    ...(footnote.length ? {footnote: footnote.join('\n')} : {}),
    seo: seoFor('priser'),
  })
  warn('Check the price groups. On the current site, hypopressive training is listed under "Naprapat".')
}

// --- Courses ----------------------------------------------------------------------
/** "Oppstart onsdag 26.08.2026" → a real date; anything else is kept as a note. */
function startFields(text: string): {startDate: string} | {startNote: string} {
  const d = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/)
  if (d) return {startDate: `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`}
  const note = text.replace(/^oppstart\s*/i, '')
  return {startNote: note.charAt(0).toUpperCase() + note.slice(1)}
}

{
  const blocks = htmlToBlocks($courses('.wpb-content-wrapper').contents())
  const lines = (b: Block) => blocksToPlainText([b]).split('\n').map(clean).filter(Boolean)

  const headerIndex = blocks.findIndex((b) => b.style === 'normal' && lines(b).some((l) => /\d,-$/.test(l)))
  const h2Index = blocks.findIndex((b) => b.style === 'h2')

  if (headerIndex === -1) {
    warn('Could not parse the Courses page. All text was put in one course. Clean it up manually.')
    docs.push({_id: 'course-kurs', _type: 'course', title: 'Kurs', slug: slug('kurs'), body: blocks, visible: true, sortOrder: 10})
  } else {
    const header = lines(blocks[headerIndex])
    const title = header[0]
    const sessions: unknown[] = []
    const consumed = new Set([headerIndex])

    blocks.forEach((b, i) => {
      if (h2Index !== -1 && i >= h2Index) return
      const [first, second] = lines(b)
      const m = first?.match(/^(\p{L}+dager?\s+kl\.?\s*[\d.:]+)\s*:\s*(.*)$/iu)
      if (!m) return
      consumed.add(i)
      const instructorName = second?.match(/kursholder\s+(\p{L}+)/iu)?.[1]
      const instructor = instructorName && employees.find((e) => firstName(e.name) === firstName(instructorName))
      if (instructorName && !instructor) warn(`Could not find the instructor "${instructorName}" among the employees.`)
      sessions.push({
        _type: 'courseSession',
        _key: key(),
        schedule: m[1],
        ...startFields(clean(m[2].replace(/fullbooket!?/i, ''))),
        ...(instructor ? {instructor: ref(instructor._id)} : {}),
        fullyBooked: /fullbooket/i.test(m[2]),
      })
    })

    const body = blocks.filter((b, i) => !consumed.has(i) && (h2Index === -1 || i > h2Index))
    docs.push({
      _id: `course-${slugify(title)}`,
      _type: 'course',
      title,
      slug: slug(title),
      duration: header.find((l) => /uke|dag|gang/i.test(l)),
      price: Number(header.find((l) => /\d,-$/.test(l))?.replace(/\D/g, '')),
      sessions,
      body,
      visible: true,
      sortOrder: 10,
    })
  }
}

// --- Contact page -------------------------------------------------------------
docs.push({
  _id: 'contactPage',
  _type: 'contactPage',
  heading: clean($contact('h1').first().text()) || 'Kontakt oss',
  showMap: true,
  showStaffPhones: true,
  seo: seoFor('kontakt-oss'),
})

// --- Other pages (Timeplan, cookie policy, etc.) ---------------------------
const handled = new Set(['hjem', 'om-oss', 'behandlinger', 'priser', 'kurs', 'kontakt-oss'])
for (const wp of wpPages.filter((p) => !handled.has(p.slug))) {
  const $ = await loadPage(wp.slug)
  const body = htmlToBlocks($('.wpb-content-wrapper').first().contents())
  if (!body.length) warn(`The page "${wp.slug}" looks empty.`)
  docs.push({
    _id: `page-${wp.slug}`,
    _type: 'page',
    title: cheerio.load(wp.title.rendered).text(),
    slug: {_type: 'slug', current: wp.slug},
    body,
    seo: seoFor(wp.slug),
  })
}
if (wpPageBySlug.has('timeplan')) {
  warn('The "Timeplan" page is not linked from the menu (the menu goes to bestille.no) and has older course dates than the Courses page. Decide whether to keep it.')
}

// ---------------------------------------------------------------------------
// Checks and output
// ---------------------------------------------------------------------------

// Links to internal pages that do not exist
const knownPaths = new Set(['/', ...wpPages.map((p) => `/${p.slug}`)])
const json = JSON.stringify(docs)
for (const [, href] of json.matchAll(/"href":"([^"]+)"/g)) {
  if (!href.startsWith(BASE)) continue
  const pathname = new URL(href).pathname.replace(/\/$/, '') || '/'
  if (!knownPaths.has(pathname)) warn(`Link to a page that does not exist: ${href}`)
}

const missingAlt = json.match(/"_sanityAsset":"[^"]+"(?!,"alt")/g)?.length ?? 0
if (missingAlt) warn(`${missingAlt} images have no alt text. The Studio shows a warning on each of them.`)

const unused = media.map((m) => m.source_url).filter((u) => !usedMedia.has(u))

await mkdir(OUT_DIR, {recursive: true})
const removeUndefined = (d: Doc) => JSON.parse(JSON.stringify(d)) as Doc
const finalDocs = docs.map(removeUndefined)
await writeFile(path.join(OUT_DIR, 'askimhelse.ndjson'), finalDocs.map((d) => JSON.stringify(d)).join('\n') + '\n')
await writeFile(path.join(OUT_DIR, 'askimhelse.json'), JSON.stringify(finalDocs, null, 2))

const count = (type: string) => finalDocs.filter((d) => d._type === type).length
const report = `# Export from ${BASE}

Generated ${new Date().toISOString()}

## Content

| Type | Count |
|---|---|
| Employees | ${count('employee')} |
| Treatments | ${count('treatment')} |
| Courses | ${count('course')} |
| Other pages | ${count('page')} |
| Singletons (home, about, prices, contact, settings, treatments intro) | ${finalDocs.length - count('employee') - count('treatment') - count('course') - count('page')} |
| Images in use | ${usedMedia.size} of ${media.length} in the media library |

## Check manually (${warnings.length})

${warnings.map((w) => `- [ ] ${w}`).join('\n')}

## Unused images in the media library (${unused.length})

Not imported. Download them manually if the client wants to keep them (e.g. photos of former staff).

${unused.map((u) => `- ${u}`).join('\n')}
`
await writeFile(path.join(OUT_DIR, 'report.md'), report)

console.log(`\n✓ Wrote ${finalDocs.length} documents to ${path.relative(process.cwd(), OUT_DIR)}/askimhelse.ndjson`)
console.log(`  ${warnings.length} items to check – see ${path.relative(process.cwd(), OUT_DIR)}/report.md`)
