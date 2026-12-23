import { readFile } from 'node:fs/promises'
import { approve, expect, goTo, openFactory, runDemo, tab, test } from './fixtures'
import type { Page } from '@playwright/test'

const widgets = (page: Page) =>
  page
    .getByTestId('dashboard-grid')
    .locator('[data-widget]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-widget')))
const status = (page: Page, text: string) =>
  expect(page.getByRole('main').getByText(text, { exact: true }).first()).toBeVisible({
    timeout: 15_000,
  })

test('each factory has its own dashboard, and layout edits stay local', async ({ page }) => {
  await page.goto('/')
  await openFactory(page, 'Video Content Factory')
  const video = ['storyboard', 'video-preview', 'timeline', 'voice-track']
  await expect.poll(() => widgets(page)).toEqual(video)
  await openFactory(page, 'Research Factory')
  await expect.poll(() => widgets(page)).toEqual(['project-brief', 'sources', 'workflow', 'notes'])
  await openFactory(page, 'Coding Factory')
  const coding = ['task-queue', 'code-changes', 'test-results', 'workflow']
  await expect.poll(() => widgets(page)).toEqual(coding)
  await page.getByRole('button', { name: /Review workspace permissions/ }).click()
  await expect(page.getByTestId('diff-file')).toHaveText('src/workspace/permissions.ts')

  const edit = page.getByRole('link', { name: 'Edit layout' })
  const later = page.getByRole('button', { name: 'Move Task queue later' })
  await edit.click()
  await later.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect.poll(() => widgets(page)).toEqual(coding)

  await edit.click()
  await later.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Undo' }).click()
  await page.getByRole('button', { name: 'Redo' }).click()
  const width = page.getByRole('slider', { name: 'Task queue width' })
  await width.focus()
  await page.keyboard.press('ArrowRight')
  await expect(width).toHaveAttribute('aria-valuenow', '5')
  const box = await width.boundingBox()
  if (!box) throw new Error('No resize handle')
  await page.mouse.move(box.x + 4, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + 110, box.y + 20, { steps: 5 })
  await page.mouse.up()
  expect(Number(await width.getAttribute('aria-valuenow'))).toBeGreaterThan(5)
  await page
    .locator('[data-editor-widget=workflow] [draggable=true]')
    .dragTo(page.locator('[data-editor-widget=code-changes]'))
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await expect
    .poll(() => widgets(page))
    .toEqual(['workflow', 'code-changes', 'task-queue', 'test-results'])
  await openFactory(page, 'Video Content Factory')
  await expect.poll(() => widgets(page)).toEqual(video)
  await openFactory(page, 'Coding Factory')
  await tab(page, 'Workflow').click()
  await expect(page.getByRole('status').filter({ hasText: 'Saved version 1' })).toBeVisible()
})

test('a failed Coding run can be retried, approved and sent to Video', async ({ page }) => {
  await page.goto('/')
  await openFactory(page, 'Coding Factory')
  await page.getByRole('button', { name: 'More run options' }).click()
  await page.getByRole('menuitem', { name: 'Run with a failing test' }).click()
  await expect(page.getByRole('alert').filter({ hasText: '1 of 4 checks failed' })).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('region', { name: 'Approval' })).toBeVisible({ timeout: 15_000 })
  await approve(page)
  await page.getByRole('link', { name: 'View output' }).click()
  const original = await page.getByTestId('output-body').innerText()
  expect(original).toContain('session.redirected')
  await page.getByRole('button', { name: 'Send to another factory' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('transfer-preview')).not.toContainText('session.redirected')
  await expect(dialog).toContainText('This replaces the current brief')
  await dialog.getByRole('button', { name: 'Replace brief' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Video Content Factory' })).toBeVisible()
  await expect(page.getByLabel('Project brief')).toHaveValue(/^Release summary/)
  await page.getByTestId('brief-source').getByRole('link').click()
  expect(await page.getByTestId('output-body').innerText()).toBe(original)
})

test('Video edits make the final review stale and publishing stays simulated', async ({ page }) => {
  await page.goto('/')
  await openFactory(page, 'Video Content Factory')
  await runDemo(page)
  await expect(page.getByRole('region', { name: 'Approval' })).toContainText('review-script', {
    timeout: 15_000,
  })
  await approve(page)
  await expect(page.getByRole('region', { name: 'Approval' })).toContainText('review-video', {
    timeout: 15_000,
  })
  await tab(page, 'Dashboard').click()
  await page.getByLabel('Caption for A riverside evening').fill('ริมแม่น้ำยามเย็น')
  await page.getByRole('slider', { name: 'Playhead' }).fill('12')
  await expect(page.getByTestId('preview-caption')).toHaveText('ริมแม่น้ำยามเย็น')
  await expect(page.locator('[data-scene=scene-3] [aria-pressed]')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Remake clip for Bikes on the move' }).click()
  await expect(page.getByText('Clip version 2')).toHaveCount(1)
  await expect(page.getByText('Clip version 1')).toHaveCount(2)
  await tab(page, 'Runs').click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page.getByRole('region', { name: 'Approval' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('region', { name: 'Approval' })).toContainText('review-video', {
    timeout: 15_000,
  })
  await approve(page)
  await expect(page.getByRole('region', { name: 'Approval' })).toContainText(
    'Publishing.create_draft',
    { timeout: 15_000 },
  )
  await approve(page, 'Allow once')
  await page.getByRole('link', { name: 'View output' }).click()
  await expect(page.getByTestId('output-body')).toContainText('No video was rendered')
  await expect(page.getByTestId('output-body')).toContainText('ริมแม่น้ำยามเย็น')
})

test('builds, runs, copies, exports and imports Market Research Lab', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Create factory' }).click()
  await page.getByLabel('Factory name').fill('Market Research Lab')
  await page.getByRole('radio', { name: 'Blank' }).check()
  await page.getByRole('button', { name: 'Create factory' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Market Research Lab' })).toBeVisible()
  await expect.poll(() => widgets(page)).toEqual(['project-brief', 'notes'])
  await page.getByRole('link', { name: 'Edit layout' }).click()
  for (const name of ['Sources', 'Review queue', 'Output gallery'])
    await page.getByRole('button', { name: `Add ${name}` }).click()
  await page.getByRole('button', { name: 'Apply layout' }).click()
  await page.getByLabel('Add a sample source').fill('Invented iced tea survey')
  await page.getByRole('button', { name: 'Add', exact: true }).click()

  await tab(page, 'Workflow').click()
  const addStage = async (
    kind: string,
    name: string,
    after?: string,
    setup?: () => Promise<void>,
  ) => {
    await page.getByRole('button', { name: 'Add stage' }).click()
    await page.getByRole('menuitem', { name: kind }).click()
    await page.getByLabel('Name', { exact: true }).fill(name)
    await setup?.()
    if (after) await page.getByRole('checkbox', { name: new RegExp(`^${after}`) }).check()
  }
  await addStage('AI model', 'Research question', undefined, async () => {
    await page.getByLabel('Task').selectOption('research.collect')
    await page.getByLabel('Model', { exact: true }).selectOption({ label: 'Perplexity' })
  })
  await addStage('AI model', 'Summary', 'Research question', () =>
    page
      .getByLabel('Model', { exact: true })
      .selectOption({ label: 'Claude' })
      .then(() => undefined),
  )
  await addStage('Human approval', 'Human check', 'Summary')
  await addStage('Output', 'Report', 'Human check')
  await page.getByRole('button', { name: 'Save draft' }).click()
  await tab(page, 'Settings').click()
  await page.getByLabel('Project brief').fill('Who buys iced tea?')
  await page.getByRole('button', { name: 'Save details' }).click()
  await page.getByRole('button', { name: 'I reviewed these' }).click()
  await runDemo(page)
  await expect(page.getByRole('region', { name: 'Approval' })).toBeVisible({ timeout: 15_000 })
  await approve(page)
  await page.getByRole('link', { name: 'View output' }).click()
  await expect(page.getByTestId('output-body')).toContainText(
    'Invented iced tea survey (fictional)',
  )

  await tab(page, 'Settings').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export file' }).click(),
  ])
  const text = await readFile(await download.path(), 'utf8')
  expect(text).not.toContain('iced tea')
  await goTo(page, 'Factory Studio')
  const cards = page.getByRole('region', { name: 'Factories' }).locator('[data-factory]')
  await expect(cards).toHaveCount(4)
  const upload = async (content: string) =>
    page.getByLabel('Factory file').setInputFiles({
      name: 'factory.json',
      mimeType: 'application/json',
      buffer: Buffer.from(content),
    })
  for (const bad of [
    text.replace('"version": 1', '"version": 9'),
    text.replace('"kind": "notes"', '"kind": "remote-script"'),
  ]) {
    await upload(bad)
    await expect(page.locator('[data-sonner-toast][data-type=error]').first()).toBeVisible()
    await expect(cards).toHaveCount(4)
  }
  await upload(text)
  await expect(page.getByRole('button', { name: 'I reviewed these' })).toBeVisible()
  await openFactory(page, 'Coding Factory')
  await tab(page, 'Settings').click()
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Coding Factory copy' })).toBeVisible()
  for (const permission of await page.getByRole('switch').all())
    await expect(permission).not.toBeChecked()
})

test('a custom speech model fits narration only', async ({ page }) => {
  await page.goto('/models')
  await page.getByRole('button', { name: 'Add AI' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Model/ })
    .click()
  await page.getByLabel('Name').fill('Siam Voice')
  await page.getByLabel('Provider').fill('Custom Lab')
  await page.getByLabel('Synthesize speech').check()
  await page.getByRole('button', { name: 'Save model' }).click()
  await openFactory(page, 'Video Content Factory')
  await tab(page, 'Workflow').click()
  await page
    .getByRole('list')
    .getByRole('button', { name: /^Create clips AI model/ })
    .click()
  await page.getByText('Why some models do not fit').click()
  await expect(page.getByText(/Siam Voice cannot produce video/)).toBeVisible()
  await page
    .getByRole('list')
    .getByRole('button', { name: /^Narration AI model/ })
    .click()
  await page.getByLabel('Model', { exact: true }).selectOption({ label: 'Siam Voice' })
  await goTo(page, 'AI models')
  await page.getByRole('button', { name: 'Siam Voice options' }).click()
  await page.getByRole('menuitem', { name: 'Disable' }).click()
  await openFactory(page, 'Video Content Factory')
  await tab(page, 'Workflow').click()
  await expect(page.getByRole('list', { name: 'Workflow problems' })).toContainText(
    'Siam Voice is disabled',
  )
})

test('missing permission and outages are explained', async ({ page }) => {
  await page.goto('/mcp?server=repository')
  await page.getByRole('switch', { name: /Repository.read_issue for Coding Factory/ }).click()
  await openFactory(page, 'Coding Factory')
  await runDemo(page)
  await expect(page.getByRole('alert').filter({ hasText: 'Permission denied' })).toBeVisible({
    timeout: 15_000,
  })
  await page.getByRole('link', { name: 'View trace' }).click()
  await expect(page.getByRole('dialog')).toContainText('Repository · Repository.read_issue')
  await page.keyboard.press('Escape')
  await goTo(page, 'MCP servers')
  await page.getByRole('button', { name: /^Design/ }).click()
  await page.getByLabel('Simulated status').selectOption('offline')
  await page.getByRole('button', { name: 'Skip ahead 60 seconds' }).click()
  await expect(page.getByText('This outage is in your notifications.')).toBeVisible()
  await page.getByRole('button', { name: /^Notifications/ }).click()
  await expect(page.getByRole('dialog').getByText('MCP server disconnected')).toHaveCount(1)
  await status(page, 'Offline')
})
