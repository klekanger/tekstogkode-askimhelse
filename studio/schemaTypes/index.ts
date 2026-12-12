import {article, condition, course, employee, page, treatment} from './documents.ts'
import {articleBody, blockContent, linkItem, seo} from './objects.ts'
import {aboutPage, conditionsPage, contactPage, homePage, newsPage, priceList, siteSettings, treatmentsPage} from './singletons.ts'

export const schemaTypes = [
  // Objekter
  blockContent,
  articleBody,
  seo,
  linkItem,
  // Enkeltdokumenter
  siteSettings,
  homePage,
  aboutPage,
  treatmentsPage,
  conditionsPage,
  newsPage,
  priceList,
  contactPage,
  // Dokumenttyper
  treatment,
  condition,
  employee,
  course,
  article,
  page,
]
