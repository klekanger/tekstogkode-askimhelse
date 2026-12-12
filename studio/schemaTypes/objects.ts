import {defineArrayMember, defineField, defineType, type FieldDefinition} from 'sanity'

/**
 * A paragraph block: two heading levels, lists, bold/italic and links. `extraStyles` adds block styles
 * (articles add «Sitat»).
 */
function textBlock(extraStyles: {title: string; value: string}[] = []) {
  return defineArrayMember({
    type: 'block',
    styles: [
      {title: 'Vanlig tekst', value: 'normal'},
      {title: 'Overskrift', value: 'h2'},
      {title: 'Mellomtittel', value: 'h3'},
      ...extraStyles,
    ],
    lists: [
      {title: 'Punktliste', value: 'bullet'},
      {title: 'Nummerert liste', value: 'number'},
    ],
    marks: {
      decorators: [
        {title: 'Fet', value: 'strong'},
        {title: 'Kursiv', value: 'em'},
      ],
      annotations: [
        defineArrayMember({
          name: 'link',
          title: 'Lenke',
          type: 'object',
          fields: [
            defineField({
              name: 'href',
              title: 'Adresse',
              description: 'Nettadresse, e-post (mailto:...) eller telefon (tel:...)',
              type: 'url',
              validation: (rule) =>
                rule.required().uri({scheme: ['http', 'https', 'mailto', 'tel'], allowRelative: true}),
            }),
          ],
        }),
      ],
    },
  })
}

/**
 * Rich text. Deliberately limited: two heading levels, lists, bold/italic and links.
 * No colors, font sizes or columns – the design owns those.
 */
export const blockContent = defineType({
  name: 'blockContent',
  title: 'Tekst',
  type: 'array',
  of: [
    textBlock(),
  ],
})

/**
 * Image field with hotspot and alt text.
 * Alt text is required unless the editor marks the image as decorative (WCAG 1.1.1).
 * A plain `image` field (not a named type), so values are stored with `_type: 'image'`.
 */
export const imageField = (
  name: string,
  title: string,
  extra: {group?: string; description?: string} = {},
  extraFields: FieldDefinition[] = [],
) =>
  defineField({
    name,
    title,
    type: 'image',
    options: {hotspot: true},
    ...extra,
    fields: [
      defineField({
        name: 'alt',
        title: 'Beskrivelse av bildet',
        description: 'Kort beskrivelse for skjermlesere og søkemotorer, f.eks. «Behandlingsrom med benk».',
        type: 'string',
        hidden: ({parent}) => parent?.decorative === true,
        validation: (rule) =>
          rule.custom((alt, context) => {
            const image = context.parent as {asset?: unknown; decorative?: boolean} | undefined
            if (!image?.asset || image.decorative) return true
            return alt?.trim() ? true : 'Skriv en beskrivelse, eller kryss av for at bildet er pynt.'
          }),
      }),
      defineField({
        name: 'decorative',
        title: 'Bildet er bare pynt',
        description: 'Kryss av hvis bildet ikke gir informasjon. Skjermlesere hopper da over det.',
        type: 'boolean',
        initialValue: false,
      }),
      ...extraFields,
    ],
  })

export const seo = defineType({
  name: 'seo',
  title: 'Søkemotorer og deling',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({
      name: 'title',
      title: 'Tittel i Google',
      description: 'La stå tom for å bruke sidens tittel.',
      type: 'string',
      validation: (rule) => rule.max(60).warning('Bør være under 60 tegn'),
    }),
    defineField({
      name: 'description',
      title: 'Beskrivelse i Google',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(160).warning('Bør være under 160 tegn'),
    }),
    defineField({
      name: 'image',
      title: 'Bilde ved deling (Facebook o.l.)',
      type: 'image',
    }),
  ],
})

export const linkItem = defineType({
  name: 'linkItem',
  title: 'Lenke',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Tekst', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'url', title: 'Adresse', type: 'url', validation: (r) => r.required()}),
  ],
  preview: {select: {title: 'label', subtitle: 'url'}},
})

/**
 * Article text: the same as `blockContent`, plus pull quotes and images with a caption, as in the design's article.
 * Kept to articles, so the other pages stay as plain as before.
 */
export const articleBody = defineType({
  name: 'articleBody',
  title: 'Tekst',
  type: 'array',
  of: [
    textBlock([{title: 'Sitat', value: 'blockquote'}]),
    defineArrayMember({
      ...imageField('image', 'Bilde', {}, [defineField({name: 'caption', title: 'Bildetekst', type: 'string'})]),
    }),
  ],
})
