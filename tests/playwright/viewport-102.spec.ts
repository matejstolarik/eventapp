import { test, expect, webkit, devices, type Page, type Browser } from '@playwright/test'

// Task 102: hidden viewport diagnostics. WebKit (iPhone 15 Pro): 5 taps on the
// signature in My account open the panel, A / B / C switch the variant, 5 more
// taps close it. Playwright does not emulate the home-screen (standalone) mode,
// so this checks only that the panel works, not which variant fixes the iPhone.
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const BASE = 'http://localhost:5173/eventapp/'

async function setup(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('language', 'sk')
    localStorage.setItem('onboardingDone', '1')
  })
  await page.route('**/events.json', async (route: any) =>
    route.fulfill({ response: await route.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, route => route.abort())
}

test('102 viewport diagnostics (webkit iPhone 15 Pro)', async () => {
  test.setTimeout(90000)
  const browser: Browser = await webkit.launch()
  const ctx = await browser.newContext({ ...devices['iPhone 15 Pro'] })
  const page = await ctx.newPage()
  await setup(page)
  await page.goto(BASE)
  const nav = page.locator('nav[aria-label="Hlavná navigácia"]')
  await expect(nav).toBeVisible({ timeout: 20000 })
  await nav.getByRole('button', { name: 'Môj účet' }).click()
  const sig = page.getByTestId('account-signature')
  await sig.scrollIntoViewIfNeeded()
  const panel = page.getByTestId('dbg-viewport')
  await expect(panel).toHaveCount(0)
  for (let i = 0; i < 5; i++) await sig.click()
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('variant: A')

  for (const v of ['B', 'C', 'A']) {
    await page.getByTestId(`dbg-variant-${v}`).click()
    await expect(panel).toContainText(`variant: ${v}`)
    const cls = await page.evaluate(() => document.documentElement.className)
    expect(cls.includes('vp-b')).toBe(v === 'B')
    expect(cls.includes('vp-c')).toBe(v === 'C')
    const rows = await panel.innerText()
    console.log(`variant ${v}:`, rows.split('\n').filter(r => /#app-root|nav:|vh\//.test(r)).join(' | '))
  }

  // Stays on after a reload (localStorage), then 5 taps turn it off.
  await page.getByTestId('dbg-variant-B').click()
  await page.reload()
  await expect(panel).toBeVisible({ timeout: 20000 })
  await expect(panel).toContainText('variant: B')
  await nav.getByRole('button', { name: 'Môj účet' }).click()
  await sig.scrollIntoViewIfNeeded()
  for (let i = 0; i < 5; i++) await sig.click()
  await expect(panel).toHaveCount(0)
  const cls = await page.evaluate(() => document.documentElement.className)
  expect(cls.includes('vp-b')).toBe(false)   // without diagnostics always A
  await browser.close()
})
