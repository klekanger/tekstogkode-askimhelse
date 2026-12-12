import {ActivityIcon} from '@sanity/icons/Activity'
import {CalendarIcon} from '@sanity/icons/Calendar'
import {CogIcon} from '@sanity/icons/Cog'
import {CreditCardIcon} from '@sanity/icons/CreditCard'
import {DocumentsIcon} from '@sanity/icons/Documents'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {EnvelopeIcon} from '@sanity/icons/Envelope'
import {HeartIcon} from '@sanity/icons/Heart'
import {HomeIcon} from '@sanity/icons/Home'
import {InfoOutlineIcon} from '@sanity/icons/InfoOutline'
import {ListIcon} from '@sanity/icons/List'
import {UsersIcon} from '@sanity/icons/Users'
import type {ComponentType} from 'react'
import type {StructureBuilder, StructureResolver} from 'sanity/structure'

export const singletonTypes = new Set([
  'siteSettings',
  'homePage',
  'aboutPage',
  'treatmentsPage',
  'conditionsPage',
  'newsPage',
  'priceList',
  'contactPage',
])

const singleton = (S: StructureBuilder, type: string, title: string, icon: ComponentType) =>
  S.listItem()
    .title(title)
    .id(type)
    .icon(icon)
    .child(S.document().schemaType(type).documentId(type).title(title))

const sortedList = (S: StructureBuilder, type: string, title: string, icon: ComponentType) =>
  S.listItem()
    .title(title)
    .id(type)
    .icon(icon)
    .child(
      S.documentTypeList(type)
        .title(title)
        .defaultOrdering([{field: 'sortOrder', direction: 'asc'}]),
    )

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Innhold')
    .items([
      singleton(S, 'homePage', 'Forside', HomeIcon),
      singleton(S, 'aboutPage', 'Om oss', InfoOutlineIcon),
      S.divider(),
      sortedList(S, 'course', 'Kurs', CalendarIcon),
      S.divider(),
      singleton(S, 'newsPage', 'Aktuelt – side og visning', ListIcon),
      S.listItem()
        .title('Artikler')
        .id('article')
        .icon(DocumentTextIcon)
        .child(
          S.documentTypeList('article')
            .title('Artikler')
            .defaultOrdering([{field: 'publishedAt', direction: 'desc'}]),
        ),
      S.divider(),
      singleton(S, 'treatmentsPage', 'Behandlinger – introtekst', ListIcon),
      sortedList(S, 'treatment', 'Behandlinger', HeartIcon),
      S.divider(),
      singleton(S, 'conditionsPage', 'Symptomer – side og visning', ListIcon),
      sortedList(S, 'condition', 'Symptomer', ActivityIcon),
      S.divider(),
      singleton(S, 'priceList', 'Priser', CreditCardIcon),
      singleton(S, 'contactPage', 'Kontakt oss', EnvelopeIcon),
      sortedList(S, 'employee', 'Ansatte', UsersIcon),
      S.documentTypeListItem('page').title('Andre sider').icon(DocumentsIcon),
      S.divider(),
      singleton(S, 'siteSettings', 'Innstillinger', CogIcon),
    ])
