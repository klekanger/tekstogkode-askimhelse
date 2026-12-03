import {expect, test} from '@playwright/test'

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

test('a treatment page opens the chooser on its own group', async ({page}) => {
  await page.goto('/behandlinger/osteopati')
  await page.getByRole('button', {name: /Bestill time hos/}).click()
  const dialog = page.getByRole('dialog', {name: 'Bestill time'})
  await expect(dialog.getByRole('radio', {name: 'Osteopat'})).toBeChecked()
})

test('the mobile menu opens and links to every main page', async ({page, isMobile}) => {
  test.skip(!isMobile, 'The menu button is only shown on small screens')
  await page.goto('/')
  await page.getByRole('button', {name: 'Meny'}).click()
  const menu = page.getByRole('dialog', {name: 'Meny'})
  for (const name of ['Behandlinger', 'Kurs og trening', 'Priser', 'Om oss', 'Kontakt']) {
    await expect(menu.getByRole('link', {name})).toBeVisible()
  }
  await menu.getByRole('button', {name: 'Lukk meny'}).click()
  await expect(menu).toBeHidden()
})
