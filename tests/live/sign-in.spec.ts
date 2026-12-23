import { expect, test, type Page } from '@playwright/test'

const FAKE = 'http://localhost:54329'

async function signIn(page: Page, person: 'owner' | 'stranger') {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Continue with Google' }).click()
  await page.getByRole('link', { name: person }).click()
}
const saved = (page: Page) => expect(page.getByRole('status').getByText('Saved')).toBeVisible()

async function addNote(page: Page, title: string) {
  await page.goto('/context')
  await saved(page)
  await page.getByRole('main').getByRole('button', { name: /^New/ }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title').fill(title)
  await dialog.getByLabel('Content').fill('บันทึกจริง')
  await dialog.getByRole('button', { name: 'Save' }).click()
  // The saved note opens in a panel that covers the header.
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
  await page.keyboard.press('Escape')
}

test('visitors only reach the sign-in page', async ({ page, request, baseURL }) => {
  await page.goto('/accounts')
  await expect(page).toHaveURL('/login')
  const headers = { origin: baseURL ?? '' }
  expect((await request.put('/api/workspace', { headers, data: {} })).status()).toBe(400)
  const save = {
    revision: 0,
    saveId: crypto.randomUUID(),
    details: {
      state: {
        workspace: { id: 'w', name: 'w', activeProfileByProvider: {} },
        seededAt: 0,
        sequence: 0,
        preferences: {},
      },
      order: {},
    },
    upserts: [],
    removes: [],
  }
  expect((await request.put('/api/workspace', { headers, data: save })).status()).toBe(401)
  const foreign = { origin: 'https://elsewhere.example.test' }
  expect((await request.put('/api/workspace', { headers: foreign, data: save })).status()).toBe(403)
  expect((await request.post('/auth/signout', { headers: foreign })).status()).toBe(403)
})

test('a failed return from Google can be retried', async ({ page }) => {
  await page.goto('/auth/callback?code=wrong')
  await expect(page.getByText('Sign-in did not finish')).toBeVisible()
})

test('someone who is not a member is turned away', async ({ page }) => {
  await signIn(page, 'stranger')
  await expect(page.getByRole('heading', { name: 'No access' })).toBeVisible()
  await page.getByRole('button', { name: 'Use another account' }).click()
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible()
})

test('work survives a refresh and a new sign-in, and starts empty', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await signIn(page, 'owner')
  await expect(page.getByRole('heading', { level: 1, name: 'Factory Studio' })).toBeVisible()
  await page.goto('/overview')
  await expect(page.getByText('No accounts yet')).toBeVisible()
  await page.screenshot({ path: 'test-results-live/overview.png', fullPage: true })

  await addNote(page, 'Real note')
  await saved(page)
  await page.reload()
  await expect(page.getByText('Real note')).toBeVisible()

  const cookies = await context.cookies()
  expect(cookies.filter((c) => c.name.includes('auth-token')).every((c) => c.httpOnly)).toBe(true)
  await page.goto('/settings')
  await expect(page.getByText('Signed in as owner@example.test.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, 'owner')
  await expect(page.getByRole('heading', { level: 1, name: 'Factory Studio' })).toBeVisible()
  await page.goto('/context')
  await expect(page.getByText('Real note')).toBeVisible()
  expect(errors).toEqual([])
})

test('a stale tab cannot overwrite newer work', async ({ page, context }) => {
  await signIn(page, 'owner')
  await expect(page.getByRole('heading', { level: 1, name: 'Factory Studio' })).toBeVisible()
  await page.goto('/context')
  await saved(page)
  const other = await context.newPage()
  await addNote(other, 'From the newer tab')
  await saved(other)
  await page.getByRole('main').getByRole('button', { name: /^New/ }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title').fill('From the stale tab')
  await dialog.getByLabel('Content').fill('x')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog', { name: 'From the stale tab' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Changed in another tab')).toBeVisible()
  page.on('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Load latest' }).click()
  await expect(page.getByText('From the newer tab')).toBeVisible()
  await expect(page.getByText('From the stale tab')).toBeHidden()
})

test('an outage is visible and never looks like lost work', async ({ page, request }) => {
  await signIn(page, 'owner')
  await expect(page.getByRole('heading', { level: 1, name: 'Factory Studio' })).toBeVisible()
  await addNote(page, 'Before the outage')
  await saved(page)
  await request.get(`${FAKE}/fail?on=1`)
  try {
    await page.goto('/context')
    await expect(page.getByText('could not be opened')).toBeVisible()
  } finally {
    await request.get(`${FAKE}/fail?on=0`)
  }
  await page.goto('/context')
  await expect(page.getByText('Before the outage')).toBeVisible()
})
