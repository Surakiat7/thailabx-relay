import { expect, goTo, noOverflow, test } from './fixtures'

test('continues Claude Personal work in Claude Work', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Relay · thailabx')
  const factories = page.getByRole('region', { name: 'Factories' })
  for (const name of ['Coding Factory', 'Video Content Factory', 'Research Factory']) {
    await expect(factories.getByRole('link', { name })).toBeVisible()
  }
  await goTo(page, 'Overview')
  const cards = page.getByRole('list', { name: 'AI accounts' }).getByRole('listitem')
  await expect(cards.nth(0)).toContainText(/Claude.*Personal.*82%/)
  await expect(cards.nth(1)).toContainText(/ChatGPT.*Work.*46%/)

  await page.getByRole('button', { name: /^Claude account: Personal/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Work/ }).click()
  await expect(cards.nth(0)).toContainText(/Claude.*Work.*18%/)
  await expect(cards.nth(1)).toContainText(/ChatGPT.*Work.*46%/)
  await expect(cards.nth(2)).toContainText('Gemini')

  await page
    .getByRole('list', { name: 'Recent artifacts' })
    .getByRole('link', { name: /Dashboard layout.tsx/ })
    .click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Claude · Personal')
  await expect(sheet.getByTestId('item-body')).toContainText('DashboardLayout')

  const handoff = page.getByRole('dialog', { name: 'Handoff' })
  const prepare = async () => {
    await page
      .getByRole('dialog', { name: /Dashboard layout/ })
      .getByRole('button', { name: 'Handoff' })
      .click()
    await expect(handoff.getByLabel('To')).toHaveValue('claude-work')
    await handoff.getByLabel(/^Relay design decisions/).check()
    await handoff.getByLabel(/^Session isolation/).check()
    await handoff.getByLabel('Next step').fill('Continue the responsive dashboard')
  }
  await prepare()
  const preview = handoff.getByTestId('handoff-preview')
  await expect(preview).toContainText('Continue the responsive dashboard')
  await expect(preview).toContainText('To: Claude · Work')
  await expect(preview).not.toContainText('Usage analytics.py')
  expect((await preview.innerText()).match(/^### /gm)).toHaveLength(3)
  await handoff.getByRole('button', { name: 'Cancel' }).click()
  await prepare()
  const reviewed = await preview.innerText()
  await handoff.getByRole('button', { name: 'Simulate handoff' }).click()

  const record = page.getByRole('dialog', { name: 'Handoff to Claude · Work' })
  await expect(record).toBeVisible()
  await expect(page).toHaveURL(/\/context\?item=/)
  await record.getByText('Original handoff record').click()
  expect((await record.getByTestId('handoff-record').innerText()).trim()).toBe(reviewed.trim())
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('list', { name: 'Context' }).getByText('Handoff to Claude · Work'),
  ).toHaveCount(1)
  await noOverflow(page)

  await goTo(page, 'Artifacts')
  await page.getByRole('button', { name: /Dashboard layout.tsx/ }).click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Content').last().fill('changed later')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByTestId('item-body')).toHaveText('changed later')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder(/^Search all factories/).fill('Handoff to Claude')
  await page.getByRole('option', { name: /Handoff to Claude · Work/ }).click()
  await record.getByText('Original handoff record').click()
  expect((await record.getByTestId('handoff-record').innerText()).trim()).toBe(reviewed.trim())
})
