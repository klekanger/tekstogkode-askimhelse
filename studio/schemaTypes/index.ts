import {course, employee, page, treatment} from './documents.ts'
import {blockContent, linkItem, seo} from './objects.ts'
import {aboutPage, contactPage, homePage, priceList, siteSettings, treatmentsPage} from './singletons.ts'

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
  priceList,
  contactPage,
  // Dokumenttyper
  treatment,
  employee,
  course,
  page,
]
