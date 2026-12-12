import {defineArrayMember, defineField, defineType} from 'sanity'
import {imageField} from './objects.ts'

/** Values match schema.org `DayOfWeek`, so they go straight into the clinic's structured data. */
const WEEKDAYS = [
  {title: 'Mandag', value: 'Monday'},
  {title: 'Tirsdag', value: 'Tuesday'},
  {title: 'Onsdag', value: 'Wednesday'},
  {title: 'Torsdag', value: 'Thursday'},
  {title: 'Fredag', value: 'Friday'},
  {title: 'Lørdag', value: 'Saturday'},
  {title: 'Søndag', value: 'Sunday'},
]
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const seoField = defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'})
const groups = [
  {name: 'content', title: 'Innhold', default: true},
  {name: 'seo', title: 'SEO'},
]

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Innstillinger',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Navn på klinikken', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'description',
      title: 'Kort beskrivelse',
      description: 'Brukes i Google og ved deling når en side ikke har egen beskrivelse.',
      type: 'text',
      rows: 3,
    }),
    defineField({name: 'phone', title: 'Telefon', type: 'string'}),
    defineField({name: 'email', title: 'E-post', type: 'string', validation: (r) => r.email()}),
    defineField({
      name: 'address',
      title: 'Adresse',
      type: 'object',
      fields: [
        defineField({name: 'street', title: 'Gateadresse', type: 'string'}),
        defineField({name: 'postalCode', title: 'Postnummer', type: 'string'}),
        defineField({name: 'city', title: 'Sted', type: 'string'}),
      ],
    }),
    defineField({name: 'mapsUrl', title: 'Lenke til Google Maps', type: 'url'}),
    imageField('mapImage', 'Kartbilde', {
      description:
        'Et statisk kart som vises på Kontakt oss og forsiden, f.eks. eksportert fra openstreetmap.org (Del → Bilde). Lenker til Google Maps. Uten bilde vises adressen i en boks.',
    }),
    defineField({
      name: 'mapCredit',
      title: 'Kilde for kartbildet',
      description: 'Vises under kartet, f.eks. «© OpenStreetMap-bidragsytere».',
      type: 'string',
    }),
    defineField({
      name: 'geo',
      title: 'Kartposisjon',
      description: 'Breddegrad og lengdegrad for klinikken. Brukes av Google og kartet på «Kontakt oss».',
      type: 'geopoint',
    }),
    defineField({
      name: 'openingHours',
      title: 'Åpningstider',
      description: 'Én linje per gruppe av dager med like tider. Dager som ikke er med, vises som stengt.',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'openingHoursRow',
          title: 'Åpningstid',
          type: 'object',
          fields: [
            defineField({
              name: 'days',
              title: 'Dager',
              type: 'array',
              of: [defineArrayMember({type: 'string'})],
              options: {list: WEEKDAYS, layout: 'grid'},
              validation: (r) => r.required().min(1),
            }),
            defineField({
              name: 'opens',
              title: 'Åpner',
              description: 'F.eks. 08:00',
              type: 'string',
              validation: (r) => r.required().regex(TIME, {name: 'klokkeslett (TT:MM)'}),
            }),
            defineField({
              name: 'closes',
              title: 'Stenger',
              description: 'F.eks. 16:00',
              type: 'string',
              validation: (r) => r.required().regex(TIME, {name: 'klokkeslett (TT:MM)'}),
            }),
          ],
          preview: {
            select: {days: 'days', opens: 'opens', closes: 'closes'},
            prepare: ({days, opens, closes}) => ({
              title: (days ?? [])
                .map((d: string) => WEEKDAYS.find((w) => w.value === d)?.title ?? d)
                .join(', '),
              subtitle: `${opens ?? '?'}–${closes ?? '?'}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'cancellationPolicy',
      title: 'Avbestilling',
      description: 'F.eks. «Timer må avbestilles senest 24 timer før, ellers faktureres full pris.»',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'paymentMethods',
      title: 'Betalingsmåter',
      description: 'F.eks. Vipps, kort. Trykk Enter etter hver.',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
    }),
    defineField({name: 'facebookUrl', title: 'Facebook-side', type: 'url'}),
    defineField({name: 'instagramUrl', title: 'Instagram-profil', type: 'url'}),
    defineField({name: 'defaultShareImage', title: 'Standard delingsbilde', type: 'image'}),
  ],
  preview: {prepare: () => ({title: 'Innstillinger'})},
})

/**
 * The front page sections between the hero and «Velkommen til oss», in their default order.
 * The values are what the frontend switches on in `pages/index.astro`.
 */
export const HOME_SECTIONS = [
  {title: 'Hva vi tilbyr (behandlinger)', value: 'treatments'},
  {title: 'Fremhevet budskap', value: 'highlight'},
  {title: 'Behandlerne våre', value: 'team'},
  {title: 'Kurs og gruppetrening', value: 'courses'},
  {title: 'Aktuelt (nyheter og artikler)', value: 'news'},
]

export const homePage = defineType({
  name: 'homePage',
  title: 'Forside',
  type: 'document',
  groups,
  fields: [
    defineField({
      name: 'sections',
      title: 'Rekkefølge på forsiden',
      description:
        'Dra seksjonene for å endre rekkefølgen. Toppen av siden står alltid først og «Velkommen til oss» alltid sist.',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'homeSection',
          title: 'Seksjon',
          type: 'object',
          fields: [
            defineField({
              name: 'section',
              title: 'Seksjon',
              type: 'string',
              options: {list: HOME_SECTIONS, layout: 'radio'},
              validation: (r) => r.required(),
            }),
          ],
          preview: {
            select: {section: 'section'},
            prepare: ({section}) => ({title: HOME_SECTIONS.find((s) => s.value === section)?.title ?? 'Velg seksjon'}),
          },
        }),
      ],
      initialValue: () => HOME_SECTIONS.map(({value}) => ({_key: value, _type: 'homeSection', section: value})),
      validation: (r) => [
        r.custom((items: {section?: string}[] | undefined) => {
          const chosen = (items ?? []).map((item) => item.section)
          return new Set(chosen).size !== chosen.length ? 'Hver seksjon kan bare stå én gang.' : true
        }),
        // A section left out still shows, after the others (pages/index.astro), so this is only a nudge.
        r
          .custom((items: {section?: string}[] | undefined) => {
            if (!items || items.length === 0) return true
            const chosen = items.map((item) => item.section)
            const missing = HOME_SECTIONS.filter(({value}) => !chosen.includes(value))
            return missing.length > 0
              ? `Mangler: ${missing.map((s) => s.title).join(', ')}. Den vises etter de andre til du legger den til.`
              : true
          })
          .warning(),
      ],
    }),
    defineField({
      name: 'hero',
      title: 'Toppen av siden',
      type: 'object',
      group: 'content',
      fields: [
        defineField({
          name: 'eyebrow',
          title: 'Liten tekst over overskriften',
          description: 'F.eks. «Tverrfaglig klinikk i Askim sentrum».',
          type: 'string',
        }),
        defineField({name: 'heading', title: 'Overskrift', type: 'string', validation: (r) => r.required()}),
        defineField({name: 'text', title: 'Tekst', type: 'text', rows: 5}),
        defineField({
          name: 'points',
          title: 'Korte punkter',
          description: 'Vises med hake under knappene, f.eks. «Ingen henvisning fra lege». Maks tre.',
          type: 'array',
          of: [defineArrayMember({type: 'string'})],
          validation: (r) => r.max(3),
        }),
        imageField('image', 'Bilde'),
      ],
    }),
    defineField({
      name: 'highlight',
      title: 'Fremhevet budskap',
      description: 'Feltet under toppen, f.eks. «Du kan komme direkte til oss uten henvisning».',
      type: 'object',
      group: 'content',
      fields: [
        defineField({name: 'heading', title: 'Overskrift', type: 'string'}),
        defineField({name: 'text', title: 'Tekst', type: 'text', rows: 3}),
        defineField({
          name: 'note',
          title: 'Merknad',
          description: 'Liten tekst nederst, f.eks. «Behandlingen omfattes ikke av frikortordningen».',
          type: 'string',
        }),
        imageField('image', 'Bilde'),
      ],
    }),
    defineField({
      name: 'coursesIntro',
      title: 'Tekst om kurs',
      description: 'Vises under overskriften «Kurs og gruppetrening», f.eks. «Små grupper ledet av behandlerne våre».',
      type: 'text',
      rows: 2,
      group: 'content',
    }),
    defineField({
      name: 'closingText',
      title: 'Avslutningstekst',
      description: 'Vises under «Velkommen til oss» nederst på siden.',
      type: 'string',
      group: 'content',
    }),
    seoField,
  ],
  preview: {prepare: () => ({title: 'Forside'})},
})

export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'Om oss',
  type: 'document',
  groups,
  fields: [
    defineField({name: 'heading', title: 'Overskrift', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({
      name: 'summary',
      title: 'Kort introduksjon',
      description: 'Vises også på forsiden.',
      type: 'text',
      rows: 4,
      group: 'content',
    }),
    defineField({name: 'body', title: 'Tekst', type: 'blockContent', group: 'content'}),
    imageField('image', 'Bilde', {group: 'content'}),
    defineField({
      name: 'foundedYear',
      title: 'Etablert år',
      description: 'Vises som «Siden …». Antall behandlere telles automatisk.',
      type: 'number',
      group: 'content',
      validation: (r) => r.integer().min(1900).max(new Date().getFullYear()),
    }),
    defineField({
      name: 'principles',
      title: 'Slik jobber vi',
      description: 'Tre korte punkter.',
      type: 'array',
      group: 'content',
      validation: (r) => r.max(3),
      of: [
        defineArrayMember({
          name: 'principle',
          title: 'Punkt',
          type: 'object',
          fields: [
            defineField({name: 'title', title: 'Overskrift', type: 'string', validation: (r) => r.required()}),
            defineField({name: 'text', title: 'Tekst', type: 'text', rows: 3}),
          ],
          preview: {select: {title: 'title', subtitle: 'text'}},
        }),
      ],
    }),
    defineField({
      name: 'recruitment',
      title: 'Ledig behandlerrom',
      description: 'Valgfri boks nederst på siden. La overskriften stå tom for å skjule den.',
      type: 'object',
      group: 'content',
      options: {collapsible: true, collapsed: true},
      fields: [
        defineField({name: 'heading', title: 'Overskrift', type: 'string'}),
        defineField({name: 'text', title: 'Tekst', type: 'text', rows: 3}),
        defineField({name: 'link', title: 'Lenke', type: 'linkItem'}),
      ],
    }),
    defineField({
      name: 'staffHeading',
      title: 'Overskrift over ansatte',
      type: 'string',
      initialValue: 'Våre ansatte',
      group: 'content',
    }),
    seoField,
  ],
  preview: {prepare: () => ({title: 'Om oss'})},
})

export const treatmentsPage = defineType({
  name: 'treatmentsPage',
  title: 'Behandlinger – introtekst',
  type: 'document',
  groups,
  fields: [
    defineField({name: 'heading', title: 'Sidetittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({name: 'introHeading', title: 'Overskrift', type: 'string', group: 'content'}),
    defineField({
      name: 'intro',
      title: 'Introtekst',
      description: 'Vises over listen med behandlinger, både her og på forsiden.',
      type: 'text',
      rows: 5,
      group: 'content',
    }),
    seoField,
  ],
  preview: {prepare: () => ({title: 'Behandlinger – introtekst'})},
})

export const conditionsPage = defineType({
  name: 'conditionsPage',
  title: 'Symptomer – side',
  type: 'document',
  groups,
  fields: [
    defineField({
      name: 'showInMenu',
      title: 'Vis "Symptomer" på nettsiden',
      description:
        'Viser «Symptomer» i hovedmenyen, og sidene blir synlige for besøkende og Google. Før det kan de bare ses i forhåndsvisningen.',
      type: 'boolean',
      group: 'content',
      initialValue: false,
    }),
    defineField({
      name: 'heading',
      title: 'Sidetittel',
      description: 'F.eks. «Hvilke symptomer har du?».',
      type: 'string',
      group: 'content',
      validation: (r) => r.required(),
    }),
    defineField({name: 'intro', title: 'Introtekst', type: 'text', rows: 3, group: 'content'}),
    defineField({
      name: 'helpText',
      title: 'Tekst i bestillingsboksen',
      description: 'Vises på hvert symptom ved «Bestill time», f.eks. «Du trenger ikke henvisning.»',
      type: 'text',
      rows: 2,
      group: 'content',
    }),
    defineField({
      name: 'unsure',
      title: 'Finner du ikke symptomet ditt?',
      description: 'Boksen nederst på oversikten.',
      type: 'object',
      group: 'content',
      fields: [
        defineField({name: 'heading', title: 'Overskrift', type: 'string'}),
        defineField({name: 'text', title: 'Tekst', type: 'text', rows: 3}),
      ],
    }),
    seoField,
  ],
  preview: {
    select: {show: 'showInMenu'},
    prepare: ({show}) => ({title: 'Symptomer – side', subtitle: show ? 'Vises på nettsiden' : 'Skjult for besøkende'}),
  },
})

export const newsPage = defineType({
  name: 'newsPage',
  title: 'Aktuelt – side og visning',
  type: 'document',
  groups,
  fields: [
    defineField({
      name: 'showInMenu',
      title: 'Vis Aktuelt på nettsiden',
      description:
        'Viser Aktuelt i menyen, på forsiden og i bunnen av sidene, og artiklene blir synlige for besøkende og Google. Før det kan de bare ses i forhåndsvisningen.',
      type: 'boolean',
      group: 'content',
      initialValue: false,
    }),
    defineField({
      name: 'name',
      title: 'Navn',
      description:
        'Brukes i menyen, som overskrift og i brødsmulene, f.eks. «Aktuelt» eller «Nyheter». Adressen er alltid /aktuelt.',
      type: 'string',
      group: 'content',
      initialValue: 'Aktuelt',
      validation: (r) => r.required().max(30),
    }),
    defineField({
      name: 'intro',
      title: 'Introtekst',
      description: 'Vises under overskriften på oversiktssiden.',
      type: 'text',
      rows: 3,
      group: 'content',
    }),
    defineField({
      name: 'frontPageIntro',
      title: 'Tekst på forsiden',
      description: 'Vises under overskriften på forsiden, f.eks. «Nyheter fra klinikken og fagartikler skrevet av behandlerne våre».',
      type: 'text',
      rows: 2,
      group: 'content',
    }),
    seoField,
  ],
  preview: {
    select: {name: 'name', show: 'showInMenu'},
    prepare: ({name, show}) => ({
      title: `${name || 'Aktuelt'} – side og visning`,
      subtitle: show ? 'Vises på nettsiden' : 'Skjult for besøkende',
    }),
  },
})

export const priceList = defineType({
  name: 'priceList',
  title: 'Priser',
  type: 'document',
  groups,
  fields: [
    defineField({name: 'heading', title: 'Sidetittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({
      name: 'intro',
      title: 'Introtekst',
      description: 'F.eks. «Du kan bestille time direkte, uten henvisning fra lege.»',
      type: 'text',
      rows: 3,
      group: 'content',
    }),
    defineField({
      name: 'points',
      title: 'Korte punkter',
      description: 'Vises under introen, f.eks. «Ingen henvisning nødvendig». Maks tre.',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'string'})],
      validation: (r) => r.max(3),
    }),
    defineField({
      name: 'groups',
      title: 'Prisgrupper',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'priceGroup',
          title: 'Prisgruppe',
          type: 'object',
          fields: [
            defineField({name: 'title', title: 'Navn', type: 'string', validation: (r) => r.required()}),
            defineField({
              name: 'subtitle',
              title: 'Undertittel',
              description: 'F.eks. «Første konsultasjon inkluderer undersøkelse».',
              type: 'string',
            }),
            defineField({
              name: 'treatment',
              title: 'Behandling',
              description: 'Prisene vises også på denne behandlingens side.',
              type: 'reference',
              to: [{type: 'treatment'}],
            }),
            defineField({
              name: 'items',
              title: 'Priser',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'priceItem',
                  title: 'Pris',
                  type: 'object',
                  fields: [
                    defineField({name: 'label', title: 'Hva', type: 'string', validation: (r) => r.required()}),
                    defineField({
                      name: 'price',
                      title: 'Pris (kr)',
                      type: 'number',
                      validation: (r) => r.required().min(0),
                    }),
                    defineField({name: 'note', title: 'Merknad', type: 'string'}),
                  ],
                  preview: {
                    select: {title: 'label', price: 'price'},
                    prepare: ({title, price}) => ({title, subtitle: price != null ? `${price},-` : ''}),
                  },
                }),
              ],
            }),
          ],
          preview: {
            select: {title: 'title', items: 'items'},
            prepare: ({title, items}) => ({title, subtitle: `${items?.length ?? 0} priser`}),
          },
        }),
      ],
    }),
    defineField({name: 'footnote', title: 'Tekst under prislisten', type: 'text', rows: 3, group: 'content'}),
    seoField,
  ],
  preview: {prepare: () => ({title: 'Priser'})},
})

export const contactPage = defineType({
  name: 'contactPage',
  title: 'Kontakt oss',
  type: 'document',
  groups,
  description: 'Adresse og telefon hentes fra Innstillinger. Telefonlisten hentes fra Ansatte.',
  fields: [
    defineField({name: 'heading', title: 'Sidetittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    defineField({name: 'intro', title: 'Tekst', type: 'blockContent', group: 'content'}),
    defineField({name: 'showMap', title: 'Vis kart', type: 'boolean', initialValue: true, group: 'content'}),
    defineField({
      name: 'showStaffPhones',
      title: 'Vis telefonnummer til behandlerne',
      type: 'boolean',
      initialValue: true,
      group: 'content',
    }),
    seoField,
  ],
  preview: {prepare: () => ({title: 'Kontakt oss'})},
})
