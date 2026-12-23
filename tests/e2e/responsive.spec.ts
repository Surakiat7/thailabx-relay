import { expect, noOverflow, test } from './fixtures'

const paths = [
  '/',
  '/factories/new',
  '/factories/coding',
  '/factories/coding?edit=layout',
  '/factories/video',
  '/factories/video/workflow',
  '/factories/video/runs?run=run-2',
  '/factories/research',
  '/factories/research/settings',
  '/factories/research/outputs?output=output-run-3',
  '/models',
  '/mcp',
  '/overview',
  '/accounts',
  '/artifacts',
  '/context',
  '/wiki?page=wiki-session-isolation',
  '/orchestrator',
  '/traces?trace=trace-tests',
  '/advisor',
  '/notifications',
  '/settings',
  '/settings/notifications',
  '/help',
  '/login',
]

for (const path of paths) {
  test(`fits the screen: ${path}`, async ({ page }, info) => {
    await page.goto(path)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    await noOverflow(page)
    const unnamed = await page
      .locator('button, a[href], input:not([type=file]), select, textarea')
      .evaluateAll((elements) =>
        elements
          .filter((el) => el.checkVisibility() && !el.closest('[aria-hidden=true]'))
          .filter(
            (el) =>
              !(
                el.getAttribute('aria-label') ||
                el.getAttribute('aria-labelledby') ||
                el.textContent?.trim() ||
                (el as HTMLInputElement).labels?.length
              ),
          )
          .map((el) => el.outerHTML.slice(0, 160)),
      )
    expect(unnamed).toEqual([])
    const name = path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'
    await page.screenshot({
      path: `test-results/screens/${info.project.name}-${name}.png`,
      fullPage: true,
    })
  })
}
