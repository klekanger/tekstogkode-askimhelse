import {ActivityIcon} from '@sanity/icons/Activity'
import {CalendarIcon} from '@sanity/icons/Calendar'
import {DocumentIcon} from '@sanity/icons/Document'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {HeartIcon} from '@sanity/icons/Heart'
import {UserIcon} from '@sanity/icons/User'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {imageField} from './objects.ts'

/** Today's date in Norway as «YYYY-MM-DD», the same comparison the website uses to hide past course groups. */
const todayInNorway = () => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Oslo'}).format(new Date())

/** The body areas that group conditions on /symptomer. The frontend has the same list in `src/lib/conditions.ts`. */
export const CONDITION_AREAS = [
  {title: 'Rygg og nakke', value: 'rygg-nakke'},
  {title: 'Hode', value: 'hode'},
  {title: 'Ledd og muskler', value: 'ledd-muskler'},
  {title: 'Svangerskap og barsel', value: 'svangerskap-barsel'},
  {title: 'Psykisk helse', value: 'psykisk-helse'},
  {title: 'Langvarige smerter', value: 'langvarige-smerter'},
]

/** The professions a visitor can book. Used by the «Bestill time» chooser (ADR 0004). */
export const PROFESSIONS = [
  {title: 'Osteopat', value: 'osteopat'},
  {title: 'Naprapat', value: 'naprapat'},
  {title: 'Kognitiv terapeut', value: 'kognitiv-terapeut'},
  {title: 'Trening', value: 'trening'},
]

/** The two kinds of post under Aktuelt. The frontend has the same list in `src/lib/news.ts`. */
export const ARTICLE_KINDS = [
  {title: 'Nyhet', value: 'nyhet'},
  {title: 'Fagartikkel', value: 'fagartikkel'},
]

const sortOrder = defineField({
  name: 'sortOrder',
  title: 'Rekkefølge',
  description: 'Lavt tall vises først.',
  type: 'number',
  initialValue: 100,
})

const visible = defineField({
  name: 'visible',
  title: 'Vis på nettsiden',
  type: 'boolean',
  initialValue: true,
})

const slug = (source: string) =>
  defineField({
    name: 'slug',
    title: 'Adresse (URL)',
    type: 'slug',
    options: {source, maxLength: 80},
    validation: (r) => r.required(),
  })

const groups = [
  {name: 'content', title: 'Innhold', default: true},
  {name: 'seo', title: 'SEO'},
]

const orderings = [{title: 'Rekkefølge', name: 'sortOrder', by: [{field: 'sortOrder', direction: 'asc' as const}]}]

export const employee = defineType({
  name: 'employee',
  title: 'Ansatt',
  type: 'document',
  icon: UserIcon,
  orderings,
  fields: [
    defineField({name: 'name', title: 'Navn', type: 'string', validation: (r) => r.required()}),
    slug('name'),
    defineField({
      name: 'role',
      title: 'Tittel',
      description: 'F.eks. «Osteopat og fysioterapeut».',
      type: 'string',
    }),
    defineField({
      name: 'professions',
      title: 'Yrke',
      description: 'Styrer hvor behandleren vises i «Bestill time». Velg alle som passer.',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      options: {list: PROFESSIONS, layout: 'grid'},
      validation: (r) =>
        r.custom((professions, context) =>
          context.document?.visible !== false && !professions?.length ? 'Velg minst ett yrke.' : true,
        ),
    }),
    imageField('image', 'Bilde'),
    defineField({
      name: 'shortBio',
      title: 'Kort presentasjon',
      description: 'To–tre setninger til kortet på «Om oss». Maks 300 tegn.',
      type: 'text',
      rows: 3,
      validation: (r) => r.max(300),
    }),
    defineField({name: 'bio', title: 'Om meg', type: 'blockContent'}),
    defineField({name: 'phone', title: 'Telefon', type: 'string'}),
    defineField({name: 'email', title: 'E-post', type: 'string', validation: (r) => r.email()}),
    defineField({
      name: 'bookingUrl',
      title: 'Lenke til timebestilling',
      description: 'Behandlerens side i bestille.no eller EasyPractice. Må fylles ut når behandleren vises på nettsiden.',
      type: 'url',
      validation: (r) =>
        r
          .uri({scheme: ['https']})
          .custom((url, context) =>
            context.document?.visible !== false && !url ? 'Behandlere som vises på nettsiden, må ha en bookinglenke.' : true,
          ),
    }),
    visible,
    sortOrder,
  ],
  preview: {
    select: {title: 'name', subtitle: 'role', media: 'image', visible: 'visible'},
    prepare: ({title, subtitle, media, visible}) => ({
      title: visible === false ? `${title} (skjult)` : title,
      subtitle,
      media,
    }),
  },
})

export const treatment = defineType({
  name: 'treatment',
  title: 'Behandling',
  type: 'document',
  icon: HeartIcon,
  orderings,
  groups,
  fields: [
    defineField({name: 'name', title: 'Navn', type: 'string', group: 'content', validation: (r) => r.required()}),
    {...slug('name'), group: 'content'},
    defineField({
      name: 'profession',
      title: 'Fag',
      description: 'Bestemmer hvilke behandlere «Bestill time» på behandlingens side viser. «Trening» sender til kurssiden.',
      type: 'string',
      group: 'content',
      options: {list: PROFESSIONS, layout: 'radio', direction: 'horizontal'},
    }),
    defineField({
      name: 'summary',
      title: 'Kort beskrivelse',
      description: 'Én eller to setninger. Brukes i oversikter og i Google.',
      type: 'text',
      rows: 2,
      group: 'content',
    }),
    imageField('image', 'Bilde', {group: 'content'}),
    defineField({name: 'body', title: 'Tekst', type: 'blockContent', group: 'content'}),
    defineField({
      name: 'faq',
      title: 'Spørsmål og svar',
      description: 'Valgfritt. Vanlige spørsmål om behandlingen.',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'faqItem',
          title: 'Spørsmål',
          type: 'object',
          fields: [
            defineField({name: 'question', title: 'Spørsmål', type: 'string', validation: (r) => r.required()}),
            defineField({name: 'answer', title: 'Svar', type: 'text', rows: 4, validation: (r) => r.required()}),
          ],
          preview: {select: {title: 'question', subtitle: 'answer'}},
        }),
      ],
    }),
    defineField({
      name: 'practitioners',
      title: 'Behandlere',
      description: 'Hvem tilbyr denne behandlingen?',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'reference', to: [{type: 'employee'}]})],
    }),
    {...visible, group: 'content'},
    {...sortOrder, group: 'content'},
    defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'}),
  ],
  preview: {select: {title: 'name', subtitle: 'summary'}},
})

export const course = defineType({
  name: 'course',
  title: 'Kurs',
  type: 'document',
  icon: CalendarIcon,
  orderings,
  fields: [
    defineField({name: 'title', title: 'Navn', type: 'string', validation: (r) => r.required()}),
    slug('title'),
    defineField({name: 'duration', title: 'Varighet', description: 'F.eks. «8 ukers kurs».', type: 'string'}),
    defineField({name: 'price', title: 'Pris (kr)', type: 'number', validation: (r) => r.min(0)}),
    defineField({
      name: 'sessions',
      title: 'Kursgrupper',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'courseSession',
          title: 'Kursgruppe',
          type: 'object',
          fields: [
            defineField({name: 'schedule', title: 'Når', description: 'F.eks. «Onsdager kl. 11».', type: 'string'}),
            defineField({
              name: 'startDate',
              title: 'Oppstart',
              description: 'Første kursdag. Gruppen skjules på nettsiden når datoen har passert.',
              type: 'date',
              options: {dateFormat: 'DD.MM.YYYY'},
              validation: (r) =>
                r
                  .custom((date: string | undefined) =>
                    date && date < todayInNorway()
                      ? 'Datoen har passert, så gruppen vises ikke lenger på nettsiden. Legg inn neste oppstart, eller fjern gruppen.'
                      : true,
                  )
                  .warning(),
            }),
            defineField({
              name: 'startNote',
              title: 'Merknad om oppstart',
              description: 'Brukes når datoen ikke er klar, f.eks. «Slutten av oktober – mer info kommer».',
              type: 'string',
              validation: (r) => [
                r.custom((note, context) => {
                  const session = context.parent as {startDate?: string} | undefined
                  return session?.startDate || note ? true : 'Fyll ut oppstartsdato eller en merknad.'
                }),
                r
                  .custom((note, context) => {
                    const session = context.parent as {startDate?: string} | undefined
                    return note && !session?.startDate
                      ? 'Uten oppstartsdato vises gruppen, og tar imot påmeldinger, til noen fjerner den. Legg inn datoen når den er klar.'
                      : true
                  })
                  .warning(),
              ],
            }),
            defineField({name: 'instructor', title: 'Kursholder', type: 'reference', to: [{type: 'employee'}]}),
            defineField({name: 'fullyBooked', title: 'Fullbooket', type: 'boolean', initialValue: false}),
          ],
          preview: {
            select: {
              title: 'schedule',
              startDate: 'startDate',
              startNote: 'startNote',
              instructor: 'instructor.name',
              full: 'fullyBooked',
            },
            prepare: ({title, startDate, startNote, instructor, full}) => ({
              title: [title, startDate && startDate < todayInNorway() ? 'SKJULT, DATOEN HAR PASSERT' : full && 'FULLBOOKET']
                .filter(Boolean)
                .join(' – '),
              subtitle: [startDate?.split('-').reverse().join('.') ?? startNote, instructor].filter(Boolean).join(' · '),
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'summary',
      title: 'Kort beskrivelse',
      description: 'Én eller to setninger til kortet på forsiden. Står den tom, brukes starten av beskrivelsen.',
      type: 'text',
      rows: 2,
      validation: (r) => r.max(160).warning('Hold den under 160 tegn, så kortet ikke blir for langt.'),
    }),
    defineField({name: 'body', title: 'Beskrivelse', type: 'blockContent'}),
    defineField({
      name: 'signupEmail',
      title: 'Påmeldinger sendes til',
      description:
        'E-postadressen som får påmeldinger fra skjemaet på nettsiden. Står den tom, brukes klinikkens e-post fra Innstillinger. Bruk en adresse på klinikken, ikke en privat.',
      type: 'string',
      validation: (r) => r.email(),
    }),
    defineField({
      name: 'signupUrl',
      title: 'Lenke til ekstern påmelding',
      description: 'Bare hvis påmeldingen skjer i et annet system. Da vises en lenke dit i stedet for skjemaet.',
      type: 'url',
    }),
    visible,
    sortOrder,
  ],
  preview: {select: {title: 'title', subtitle: 'duration'}},
})

export const page = defineType({
  name: 'page',
  title: 'Side',
  type: 'document',
  icon: DocumentIcon,
  groups,
  fields: [
    defineField({name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    {...slug('title'), group: 'content'},
    defineField({name: 'body', title: 'Tekst', type: 'blockContent', group: 'content'}),
    defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'}),
  ],
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})

export const condition = defineType({
  name: 'condition',
  title: 'Symptom',
  type: 'document',
  icon: ActivityIcon,
  orderings,
  groups,
  fields: [
    defineField({
      name: 'name',
      title: 'Navn',
      description: 'Slik folk selv sier det, f.eks. «Ryggsmerter» eller «Stiv nakke».',
      type: 'string',
      group: 'content',
      validation: (r) => r.required(),
    }),
    {...slug('name'), group: 'content'},
    defineField({
      name: 'area',
      title: 'Område',
      description: 'Symptomene kan filtreres på område på oversiktssiden.',
      type: 'string',
      group: 'content',
      options: {list: CONDITION_AREAS, layout: 'radio'},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'summary',
      title: 'Kort beskrivelse',
      description: 'Én eller to setninger. Vises på kortet i oversikten, øverst på siden og i Google. Maks 220 tegn.',
      type: 'text',
      rows: 3,
      group: 'content',
      validation: (r) => r.required().max(220),
    }),
    imageField('image', 'Bilde', {group: 'content'}),
    defineField({
      name: 'body',
      title: 'Om symptomet',
      description: 'Hva symptomet er, og typiske tegn. Vises under overskriften «Om …».',
      type: 'blockContent',
      group: 'content',
    }),
    defineField({
      name: 'selfCare',
      title: 'Dette kan du gjøre selv',
      description: 'Korte råd, ett per linje. Valgfritt.',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'warningSigns',
      title: 'Kontakt lege eller legevakt hvis du har',
      description: 'Faresignaler, ett per linje. Vises i en egen boks med numrene til legevakt (116 117) og akutt (113). Valgfritt.',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'string'})],
    }),
    defineField({
      name: 'helpHeading',
      title: 'Overskrift i bestillingsboksen',
      description: 'F.eks. «Få hjelp med ryggen». Står den tom, brukes «Få hjelp».',
      type: 'string',
      group: 'content',
    }),
    defineField({
      name: 'treatmentsIntro',
      title: 'Behandling – introtekst',
      description: 'Vises over behandlingene, f.eks. «Både osteopater og naprapater behandler ryggsmerter.»',
      type: 'text',
      rows: 3,
      group: 'content',
    }),
    defineField({
      name: 'treatments',
      title: 'Behandling som kan hjelpe',
      description: 'Den første bestemmer hva «Bestill time» på siden viser.',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          name: 'conditionTreatment',
          title: 'Behandling',
          type: 'object',
          fields: [
            defineField({
              name: 'item',
              title: 'Behandling eller kurs',
              type: 'reference',
              to: [{type: 'treatment'}, {type: 'course'}],
              validation: (r) => r.required(),
            }),
            defineField({
              name: 'text',
              title: 'Hvordan den hjelper mot dette symptomet',
              description: 'Står den tom, brukes behandlingens korte beskrivelse.',
              type: 'text',
              rows: 3,
            }),
          ],
          preview: {
            select: {title: 'item.name', course: 'item.title', subtitle: 'text'},
            prepare: ({title, course, subtitle}) => ({title: title ?? course, subtitle}),
          },
        }),
      ],
      validation: (r) => r.min(1).warning('Legg inn minst én behandling, så siden kan vise hvem som kan hjelpe.'),
    }),
    defineField({
      name: 'related',
      title: 'Relaterte symptomer',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'reference', to: [{type: 'condition'}]})],
      validation: (r) => r.unique().max(4),
    }),
    {...visible, group: 'content'},
    {...sortOrder, group: 'content'},
    defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'}),
  ],
  preview: {
    select: {title: 'name', area: 'area', media: 'image', visible: 'visible'},
    prepare: ({title, area, media, visible}) => ({
      title: visible === false ? `${title} (skjult)` : title,
      subtitle: CONDITION_AREAS.find((a) => a.value === area)?.title,
      media,
    }),
  },
})

export const article = defineType({
  name: 'article',
  title: 'Artikkel',
  type: 'document',
  icon: DocumentTextIcon,
  groups,
  orderings: [{title: 'Nyeste først', name: 'publishedAtDesc', by: [{field: 'publishedAt', direction: 'desc'}]}],
  fields: [
    defineField({name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    {...slug('title'), group: 'content'},
    defineField({
      name: 'kind',
      title: 'Type',
      description: 'Nyheter er korte beskjeder fra klinikken. Fagartikler er lengre tekster om kropp, trening og helse.',
      type: 'string',
      group: 'content',
      options: {list: ARTICLE_KINDS, layout: 'radio', direction: 'horizontal'},
      initialValue: 'nyhet',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publiseringsdato',
      description: 'Artiklene sorteres etter denne datoen. Settes den fram i tid, vises artikkelen først fra da.',
      type: 'datetime',
      group: 'content',
      options: {dateFormat: 'DD.MM.YYYY', timeFormat: 'HH:mm'},
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Ingress',
      description: 'Én eller to setninger. Vises under tittelen, på kortene og i Google. Maks 220 tegn.',
      type: 'text',
      rows: 3,
      group: 'content',
      validation: (r) => r.required().max(220),
    }),
    imageField('image', 'Hovedbilde', {
      group: 'content',
      description: 'Valgfritt, men artikler med bilde får mest plass på forsiden og øverst på Aktuelt.',
    }),
    defineField({
      name: 'imageCaption',
      title: 'Bildetekst',
      type: 'string',
      group: 'content',
      hidden: ({document}) => !(document?.image as {asset?: unknown} | undefined)?.asset,
    }),
    defineField({
      name: 'author',
      title: 'Skrevet av',
      description: 'Valgfritt. Med en behandler vises bilde, kort presentasjon og «Bestill time» nederst i artikkelen.',
      type: 'reference',
      group: 'content',
      to: [{type: 'employee'}],
    }),
    defineField({name: 'body', title: 'Tekst', type: 'articleBody', group: 'content'}),
    defineField({
      name: 'readMore',
      title: 'Les mer om',
      description: 'Valgfritt. En boks nederst i teksten som lenker til et symptom, en behandling eller et kurs.',
      type: 'reference',
      group: 'content',
      to: [{type: 'condition'}, {type: 'treatment'}, {type: 'course'}],
    }),
    defineField({
      name: 'related',
      title: 'Les også',
      description: 'Valgfritt, maks tre. Står den tom, vises de nyeste artiklene.',
      type: 'array',
      group: 'content',
      of: [defineArrayMember({type: 'reference', to: [{type: 'article'}]})],
      validation: (r) => r.unique().max(3),
    }),
    {...visible, group: 'content'},
    defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'}),
  ],
  preview: {
    select: {title: 'title', kind: 'kind', date: 'publishedAt', media: 'image', visible: 'visible'},
    prepare: ({title, kind, date, media, visible}) => ({
      title: visible === false ? `${title} (skjult)` : title,
      subtitle: [
        ARTICLE_KINDS.find((k) => k.value === kind)?.title,
        date && new Intl.DateTimeFormat('nb-NO', {dateStyle: 'medium', timeZone: 'Europe/Oslo'}).format(new Date(date)),
      ]
        .filter(Boolean)
        .join(' · '),
      media,
    }),
  },
})
