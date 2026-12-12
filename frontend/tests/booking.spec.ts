import {expect, test} from '@playwright/test'
import {firstPathUnder} from './pages'

test('«Bestill time» opens, switches group, and closes with Escape', async ({page}) => {
  await page.goto('/')
  const opener = page.getByRole('banner').getByRole('button', {name: /^Bestill( time)?$/})
  await opener.click()

  const dialog = page.getByRole('dialog', {name: 'Bestill time'})
  await expect(dialog).toBeVisible()

  // Every practitioner link says where it goes and opens in a new tab.
  const firstLink = dialog.getByRole('link').first()
  await expect(firstLink).toHaveAttribute('target', '_blank')
  await expect(firstLink).toHaveAccessibleName(/åpnes i ny fane/)

  await dialog.getByText('Kurs og trening', {exact: true}).click()
  await expect(dialog.getByRole('link', {name: 'kurssiden'})).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
})

test('a treatment page opens the chooser on a group', async ({page, request}) => {
  const path = await firstPathUnder(request, '/behandlinger/')
  test.skip(!path, 'No treatments in this dataset')
  await page.goto(path!)
  const button = page.getByRole('button', {name: /Bestill time hos/})
  test.skip((await button.count()) === 0, 'This treatment has no practitioners to book')
  await button.first().click()
  const dialog = page.getByRole('dialog', {name: 'Bestill time'})
  await expect(dialog.getByRole('radio', {checked: true})).toHaveCount(1)
})

test('the mobile menu opens and links to every main page', async ({page, isMobile}) => {
  test.skip(!isMobile, 'The menu button is only shown on small screens')
  await page.goto('/')
  await page.getByRole('button', {name: 'Meny'}).click()
  const menu = page.getByRole('dialog', {name: 'Meny'})
  for (const name of ['Behandlinger', 'Kurs', 'Priser', 'Om klinikken', 'Kontakt og åpningstider']) {
    await expect(menu.getByRole('link', {name, exact: true})).toBeVisible()
  }
  await menu.getByRole('button', {name: 'Lukk meny'}).click()
  await expect(menu).toBeHidden()
})

test('the «Om oss» dropdown opens, and closes with Escape', async ({page, isMobile}) => {
  test.skip(isMobile, 'The dropdown is only shown on large screens')
  await page.goto('/')
  const header = page.getByRole('banner')
  const toggle = header.getByRole('button', {name: 'Om oss'})
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const contact = header.getByRole('link', {name: /Kontakt og åpningstider/})
  await expect(contact).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(contact).toBeHidden()
  await expect(toggle).toBeFocused()
})
