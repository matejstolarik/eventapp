import { test, expect, webkit, devices, type Page, type Browser } from '@playwright/test'

// Task 103: WebKit (iPhone 15 Pro) in the normal browser: layout unchanged
// (no ios-standalone class, nav ends at 824 like in 093), and the hidden
// diagnostics panel still opens / closes with 5 taps. Playwright does not
// emulate the home-screen (standalone) mode, so that part is not covered here.
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const BASE = process.env.BASE_URL || 'http://localhost:5173/eventapp/'

async function setup(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('language', 'sk')
    localStorage.setItem('onboardingDone', '1')
    localStorage.setItem('welcomeSeen', '1')
  })
  await page.route('**/events.json', async (route: any) =>
    route.fulfill({ response: await route.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, route => route.abort())
}

test('103 browser layout + diagnostics (webkit iPhone 15 Pro)', async () => {
  test.setTimeout(90000)
  const browser: Browser = await webkit.launch()
  // 393 x 852 like the 093 check: nav must end at 852 - 28 = 824.
  const ctx = await browser.newContext({ ...devices['iPhone 15 Pro'], viewport: { width: 393, height: 852 } })
  const page = await ctx.newPage()
  await setup(page)
  await page.goto(BASE)
  const nav = page.locator('nav[aria-label="Hlavná navigácia"]')
  await expect(nav).toBeVisible({ timeout: 20000 })
  const m = await page.evaluate(() => ({
    cls: document.documentElement.className,
    inner: window.innerHeight,
    navBottom: document.querySelector('nav')!.getBoundingClientRect().bottom,
    titleTop: document.querySelector('h1')?.getBoundingClientRect().top ?? -1,
  }))
  console.log('browser layout:', JSON.stringify(m))
  expect(m.cls.includes('ios-standalone')).toBe(false)
  expect(m.inner).toBe(852)
  expect(Math.round(m.navBottom)).toBe(824)

  await nav.getByRole('button', { name: 'Môj účet' }).click()
  await page.getByTestId('account-settings').click()
  const sig = page.getByTestId('account-signature')
  await sig.scrollIntoViewIfNeeded()
  const panel = page.getByTestId('dbg-viewport')
  await expect(panel).toHaveCount(0)
  for (let i = 0; i < 5; i++) await sig.click()
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('ios-standalone: false')
  await expect(page.locator('[data-testid^="dbg-variant-"]')).toHaveCount(0)
  for (let i = 0; i < 5; i++) await sig.click()
  await expect(panel).toHaveCount(0)
  await browser.close()
})
