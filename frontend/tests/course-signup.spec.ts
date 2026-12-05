import {expect, test} from '@playwright/test'

// These checks never send email: every request is rejected before anything is sent.

test('a plain visit to the signup endpoint goes back to /kurs', async ({request}) => {
  const response = await request.get('/kurs/pamelding', {maxRedirects: 0})
  expect(response.status()).toBe(303)
  expect(response.headers()['location']).toMatch(/\/kurs$/)
})

test('an incomplete signup is refused with every problem named', async ({request, baseURL}) => {
  const response = await request.post('/kurs/pamelding', {
    headers: {Accept: 'application/json', Origin: new URL(baseURL!).origin},
    form: {course: 'unknown', group: 'unknown', name: '', email: 'not-an-email', phone: '12'},
  })
  expect(response.status()).toBe(400)
  expect(response.headers()['cache-control']).toBe('private, no-store')
  const body = await response.json()
  expect(body.ok).toBe(false)
  expect(body.errors).toEqual(
    expect.arrayContaining(['Skriv inn fullt navn.', 'Skriv inn en gyldig e-postadresse.', 'Skriv inn et gyldig mobilnummer.']),
  )
})

test('every signup form has labelled, required fields', async ({page}) => {
  await page.goto('/kurs')
  for (const form of await page.locator('[data-signup-form]').all()) {
    for (const label of ['Fullt navn *', 'E-post *', 'Mobil *']) {
      await expect(form.getByLabel(label)).toHaveAttribute('required', '')
    }
    await expect(form.getByRole('radio').first()).toHaveAttribute('required', '')
    await expect(form.getByRole('checkbox')).toHaveAttribute('required', '')
  }
})
