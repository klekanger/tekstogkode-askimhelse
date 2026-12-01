import {defineArrayMember, defineField, defineType} from 'sanity'
import {imageField} from './objects.ts'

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
    defineField({
      name: 'bookingLinks',
      title: 'Timebestilling',
      description: 'Vises når man trykker «Bestill time». Én lenke per bookingsystem/yrkesgruppe.',
      type: 'array',
      of: [defineArrayMember({type: 'linkItem'})],
    }),
    defineField({name: 'facebookUrl', title: 'Facebook-side', type: 'url'}),
    defineField({name: 'instagramUrl', title: 'Instagram-profil', type: 'url'}),
    defineField({name: 'defaultShareImage', title: 'Standard delingsbilde', type: 'image'}),
  ],
  preview: {prepare: () => ({title: 'Innstillinger'})},
})

export const homePage = defineType({
  name: 'homePage',
  title: 'Forside',
  type: 'document',
  groups,
  fields: [
    defineField({
      name: 'hero',
      title: 'Toppen av siden',
      type: 'object',
      group: 'content',
      fields: [
        defineField({name: 'heading', title: 'Overskrift', type: 'string', validation: (r) => r.required()}),
        defineField({name: 'text', title: 'Tekst', type: 'text', rows: 5}),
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
        imageField('image', 'Bilde'),
      ],
    }),
    defineField({
      name: 'closingText',
      title: 'Avslutningstekst',
      description: 'Vises nederst over «Bestill time»-knappen.',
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

export const priceList = defineType({
  name: 'priceList',
  title: 'Priser',
  type: 'document',
  groups,
  fields: [
    defineField({name: 'heading', title: 'Sidetittel', type: 'string', group: 'content', validation: (r) => r.required()}),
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
