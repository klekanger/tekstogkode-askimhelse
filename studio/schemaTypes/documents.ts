import {CalendarIcon} from '@sanity/icons/Calendar'
import {DocumentIcon} from '@sanity/icons/Document'
import {HeartIcon} from '@sanity/icons/Heart'
import {UserIcon} from '@sanity/icons/User'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {imageField} from './objects.ts'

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
    imageField('image', 'Bilde'),
    defineField({name: 'bio', title: 'Om meg', type: 'blockContent'}),
    defineField({name: 'phone', title: 'Telefon', type: 'string'}),
    defineField({name: 'email', title: 'E-post', type: 'string', validation: (r) => r.email()}),
    defineField({
      name: 'bookingUrl',
      title: 'Lenke til timebestilling',
      description: 'Hvis behandleren har egen bookinglenke.',
      type: 'url',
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
  fields: [
    defineField({name: 'name', title: 'Navn', type: 'string', validation: (r) => r.required()}),
    slug('name'),
    defineField({
      name: 'summary',
      title: 'Kort beskrivelse',
      description: 'Én eller to setninger. Brukes i oversikter og i Google.',
      type: 'text',
      rows: 2,
    }),
    defineField({name: 'body', title: 'Tekst', type: 'blockContent'}),
    defineField({
      name: 'practitioners',
      title: 'Behandlere',
      description: 'Hvem tilbyr denne behandlingen?',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'employee'}]})],
    }),
    visible,
    sortOrder,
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
            defineField({name: 'start', title: 'Oppstart', type: 'string'}),
            defineField({name: 'instructor', title: 'Kursholder', type: 'reference', to: [{type: 'employee'}]}),
            defineField({name: 'fullyBooked', title: 'Fullbooket', type: 'boolean', initialValue: false}),
          ],
          preview: {
            select: {title: 'schedule', start: 'start', instructor: 'instructor.name', full: 'fullyBooked'},
            prepare: ({title, start, instructor, full}) => ({
              title: full ? `${title} – FULLBOOKET` : title,
              subtitle: [start, instructor].filter(Boolean).join(' · '),
            }),
          },
        }),
      ],
    }),
    defineField({name: 'body', title: 'Beskrivelse', type: 'blockContent'}),
    defineField({name: 'signupUrl', title: 'Lenke til påmelding', type: 'url'}),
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
  groups: [
    {name: 'content', title: 'Innhold', default: true},
    {name: 'seo', title: 'SEO'},
  ],
  fields: [
    defineField({name: 'title', title: 'Tittel', type: 'string', group: 'content', validation: (r) => r.required()}),
    {...slug('title'), group: 'content'},
    defineField({name: 'body', title: 'Tekst', type: 'blockContent', group: 'content'}),
    defineField({name: 'seo', title: 'Søkemotorer og deling', type: 'seo', group: 'seo'}),
  ],
  preview: {select: {title: 'title', subtitle: 'slug.current'}},
})
