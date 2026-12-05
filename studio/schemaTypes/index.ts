import {condition, course, employee, page, treatment} from './documents.ts'
import {blockContent, linkItem, seo} from './objects.ts'
import {aboutPage, conditionsPage, contactPage, homePage, priceList, siteSettings, treatmentsPage} from './singletons.ts'

export const schemaTypes = [
  // Objekter
  blockContent,
  seo,
  linkItem,
  // Enkeltdokumenter
  siteSettings,
  homePage,
  aboutPage,
  treatmentsPage,
  conditionsPage,
  priceList,
  contactPage,
  // Dokumenttyper
  treatment,
  condition,
  employee,
  course,
  page,
]
