import AxeBuilder from '@axe-core/playwright'
import {expect, test, type Page} from '@playwright/test'
import {CONTENT_TEMPLATES, firstPathUnder, TEMPLATES} from './pages'

/** WCAG 2.2 AA (docs/standards.md → Accessibility). */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function expectNoViolations(page: Page) {
  const {violations} = await new AxeBuilder({page}).withTags(TAGS).analyze()
  const summary = violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`)
  expect(summary, summary.join('\n\n')).toEqual([])
}

for (const path of [...TEMPLATES, '/finnes-ikke']) {
  test(`${path} has no axe violations`, async ({page}) => {
    await page.goto(path)
    await expectNoViolations(page)
  })
}

for (const prefix of CONTENT_TEMPLATES) {
  test(`a page under ${prefix} has no axe violations`, async ({page, request}) => {
    const path = await firstPathUnder(request, prefix)
    test.skip(!path, `No pages under ${prefix} in this dataset`)
    await page.goto(path!)
    await expectNoViolations(page)
  })
}

test('/aktuelt has no axe violations', async ({page}) => {
  const response = await page.goto('/aktuelt')
  test.skip(response?.status() === 404, 'Aktuelt is switched off for this host')
  await expectNoViolations(page)
})

test('the «Bestill time» dialog has no axe violations', async ({page}) => {
  await page.goto('/')
  await page.getByRole('button', {name: /^Bestill( time)?$/}).first().click()
  await expect(page.getByRole('dialog', {name: 'Bestill time'})).toBeVisible()
  await expectNoViolations(page)
})

test('the mobile menu has no axe violations', async ({page, isMobile}) => {
  test.skip(!isMobile, 'The menu button is only shown on small screens')
  await page.goto('/')
  await page.getByRole('button', {name: 'Meny'}).click()
  await expect(page.getByRole('dialog', {name: 'Meny'})).toBeVisible()
  await expectNoViolations(page)
})
