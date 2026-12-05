import AxeBuilder from '@axe-core/playwright'
import {expect, test} from '@playwright/test'

// /plager answers 404 to visitors until «Vis Plager på nettsiden» is on, so these tests skip it then.

test('/plager filters by area and links every card', async ({page}) => {
  const response = await page.goto('/plager')
  test.skip(response?.status() === 404, 'Plager is switched off for this host')

  const cards = page.locator('li[data-area]')
  test.skip((await cards.count()) === 0, 'No conditions in this dataset')

  for (const link of await cards.getByRole('link').all()) {
    await expect(link).toHaveAttribute('href', /^\/plager\/[\w-]+$/)
  }

  const filter = page.getByRole('group', {name: 'Filtrer etter område'})
  if (await filter.count()) {
    const area = filter.getByRole('button').nth(1)
    await area.click()
    await expect(area).toHaveAttribute('aria-pressed', 'true')
    const shown = await cards.filter({visible: true}).count()
    await expect(page.locator('[data-condition-count]')).toHaveText(shown === 1 ? '1 plage' : `${shown} plager`)
  }

  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(results.violations).toEqual([])
})

test('a condition page has no axe violations', async ({page}) => {
  const response = await page.goto('/plager')
  test.skip(response?.status() === 404, 'Plager is switched off for this host')
  const first = page.locator('li[data-area] a').first()
  test.skip((await first.count()) === 0, 'No conditions in this dataset')

  await first.click()
  await expect(page.getByRole('heading', {level: 1})).toBeVisible()
  const results = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(results.violations).toEqual([])
})
