import { expect, goTo, test } from './fixtures'

test('Advisor leads to the failed step and reset restores the demo', async ({ page }) => {
  await page.goto('/advisor')
  const suggestions = page.getByRole('list', { name: 'Suggestions' }).getByRole('listitem')
  await expect(suggestions).toHaveCount(2)
  await suggestions.filter({ hasText: 'Analyze test failures' }).getByRole('link').click()
  const trace = page.getByRole('dialog', { name: 'Analyze test failures' })
  await expect(trace.getByRole('alert')).toContainText('Load authentication fixture')
  await expect(trace.locator('[aria-current=step]')).toContainText(
    /Load authentication fixture.*54s/,
  )
  await page.keyboard.press('Escape')
  await goTo(page, 'Accounts')
  await page.getByRole('button', { name: 'Select Claude Work' }).click()
  await goTo(page, 'Advisor')
  await expect(suggestions).toHaveCount(1)
  await goTo(page, 'Settings')
  await page.getByRole('button', { name: 'Reset demo' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Reset demo' }).click()
  await goTo(page, 'Advisor')
  await expect(suggestions).toHaveCount(2)
})

test('the inbox keeps read state apart from open issues', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Notifications, 2 unread' }).click()
  await page.getByRole('button', { name: 'Mark all read' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Notifications, 0 unread' })).toBeFocused()
  await goTo(page, 'Advisor')
  await expect(page.getByRole('list', { name: 'Suggestions' }).getByRole('listitem')).toHaveCount(2)
  await goTo(page, 'Settings')
  await page.getByRole('link', { name: 'Notification settings' }).click()
  await expect(page.getByText('No previews yet')).toBeVisible()
  await page.getByRole('button', { name: 'Preview email' }).click()
  await expect(page.getByRole('dialog')).toContainText('Preview only · No email sent')
  await expect(
    page.frameLocator('iframe').getByRole('heading', { name: 'Run failed' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('No previews yet')).toBeVisible()
})

test('HTML stays inert, long Thai titles fit and unsafe links are refused', async ({ page }) => {
  const title = 'แผนปรับปรุงประสบการณ์ใช้งานแดชบอร์ดสำหรับทีมพัฒนาผลิตภัณฑ์ในกรุงเทพมหานครประจำไตรมาสถัดไป'
  await page.goto('/artifacts')
  await page.getByRole('button', { name: 'New artifact' }).click()
  await page.getByLabel('Title').fill(title)
  await page
    .getByLabel('Content')
    .fill('<img src=x onerror="window.hacked = true"><script>window.hacked = true</script>')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
  await expect(page.getByTestId('item-body')).toContainText('<script>')
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false)
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'New artifact' }).click()
  await page.getByLabel('Title').fill('Shared doc')
  await page.getByLabel('Save as').selectOption('link')
  await page.getByLabel('Address').fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert').filter({ hasText: /\w/ })).toBeVisible()
  await page.getByLabel('Address').fill('https://example.com/doc')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog', { name: 'Shared doc' })).toContainText('Link only')
  await page.keyboard.press('Escape')
  await goTo(page, 'Advisor')
  await expect(page.getByRole('list', { name: 'Suggestions' }).getByRole('listitem')).toHaveCount(3)
})

test('wiki links and backlinks open pages', async ({ page }) => {
  await page.goto('/context?item=context-design-decisions')
  await page.getByTestId('item-body').getByRole('link', { name: 'Session isolation' }).click()
  const sheet = page.getByRole('dialog', { name: 'Session isolation' })
  await expect(sheet.getByRole('link', { name: 'Relay design decisions' })).toBeVisible()
  await sheet.getByTestId('item-body').getByRole('link', { name: 'Handoff checklist' }).click()
  await expect(page.getByRole('dialog', { name: 'Handoff checklist' })).toBeVisible()
})

test('search works from the keyboard and returns focus', async ({ page }) => {
  await page.goto('/overview')
  const trigger = page.getByRole('button', { name: 'Search the workspace' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('zzzz')
  await expect(page.getByText('No results')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Control+k')
  await page.keyboard.type('Review API')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Review API endpoints' })).toBeVisible()
})

test('old preview links and missing records are handled', async ({ page }) => {
  for (const [hash, path] of [
    ['#factory/video/Workflow', '/factories/video/workflow'],
    ['#models', '/models'],
    ['#overview', '/overview'],
  ] as const) {
    await page.goto('about:blank')
    await page.goto(`/${hash}`)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
  }
  await page.goto('/factories/factory-gone')
  await expect(page.getByRole('link', { name: 'Open the gallery' })).toBeVisible()
})

test('the sign-in preview keeps the session', async ({ page }) => {
  await page.goto('/accounts')
  await page.getByRole('button', { name: 'Select Claude Work' }).click()
  await goTo(page, 'Settings')
  await page.getByRole('link', { name: 'Open preview' }).click()
  await page.getByRole('link', { name: /simulated/ }).click()
  await expect(page.getByRole('button', { name: /^Claude account: Work/ })).toBeVisible()
})

test('server settings never reach the browser', async ({ page, request }) => {
  const bodies: Promise<string>[] = []
  page.on('response', (r) => {
    if (/javascript|html|x-component/.test(r.headers()['content-type'] ?? ''))
      bodies.push(r.text().catch(() => ''))
  })
  await page.goto('/settings/notifications')
  await page.waitForLoadState('networkidle')
  const all = (await Promise.all(bodies)).join('\n') + (await page.content())
  expect(all.length).toBeGreaterThan(10_000)
  expect(all).not.toMatch(/dummy-resend-key|dummy-recipient/)
  expect((await request.get('/relay.svg')).status()).toBe(200)
})
