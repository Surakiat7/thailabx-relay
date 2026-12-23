import { test as base, expect, type Page } from '@playwright/test'

/** Every test fails on a browser error or a request that leaves this machine. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page, baseURL }, provide) => {
    const problems: string[] = []
    page.on('request', (request) => {
      const url = request.url()
      if (/^(data|blob|about):/.test(url)) return
      if (!baseURL || !url.startsWith(`${baseURL}/`)) problems.push(`external request: ${url}`)
    })
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
    page.on('console', (message) => {
      // Playwright's own helper is refused by the sandboxed email preview, which is the point of the sandbox.
      if (message.text().startsWith("Blocked script execution in 'about:srcdoc'")) return
      if (message.type() === 'error' && !message.text().includes('404'))
        problems.push(`console: ${message.text()}`)
    })
    await provide(page)
    expect(problems).toEqual([])
  },
})
export { expect }

/** Follows links inside the app, because loading a new address starts a new demo. */
export async function goTo(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Open navigation' })
  if (await menu.isVisible()) await menu.click()
  await page
    .getByRole('navigation', { name: /^(Main|Support)$/ })
    .getByRole('link', { name: new RegExp(`^${name}`) })
    .click()
}
export const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Factory', exact: true }).getByRole('link', { name })
export const runDemo = (page: Page) => page.getByRole('button', { name: 'Run demo' }).click()
export const approve = async (page: Page, name = 'Approve') => {
  await page
    .getByRole('region', { name: 'Approval' })
    .getByRole('button', { name, exact: true })
    .click()
}
export const openFactory = async (page: Page, title: string) => {
  await goTo(page, 'Factory Studio')
  await page.getByRole('region', { name: 'Factories' }).getByRole('link', { name: title }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
}
export const noOverflow = async (page: Page) => {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(extra).toBeLessThanOrEqual(0)
}
