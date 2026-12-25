import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 095: Fuzzer rename – home, onboarding welcome (icon), My account signature.
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const OUT_DIR = path.resolve('D:/AI/eventapp/docs/tasks/095')
fs.mkdirSync(OUT_DIR, { recursive: true })

async function setup(page: Page, onboardingDone: boolean) {
  await page.addInitScript((done) => {
    localStorage.setItem('language', 'sk')
    if (done) { localStorage.setItem('onboardingDone', '1'); localStorage.setItem('welcomeSeen', '1') }
  }, onboardingDone)
  await page.route('**/events.json', async (route: any) =>
    route.fulfill({ response: await route.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, async (route: any) => {
    const rel = route.request().url().split('/eventapp/')[1]
    try { await route.fulfill({ response: await route.fetch({ url: PAGES + rel }) }) } catch { /* test ended */ }
  })
}

const shot = (page: Page, name: string) =>
  page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css' })

test.describe('095', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }) })

  test('home', async ({ page }) => {
    await setup(page, true)
    await page.goto('')
    await expect(page.locator('nav[aria-label="Hlavná navigácia"]')).toBeVisible({ timeout: 20000 })
    expect(await page.title()).toBe('Fuzzer')
    await page.waitForTimeout(1500)
    await shot(page, 'home.jpg')
  })

  test('onboarding welcome', async ({ page }) => {
    await setup(page, false)
    await page.goto('?dbg=onboarding')
    await expect(page.getByText('Kam dnes večer?')).toBeVisible({ timeout: 20000 })
    await page.waitForTimeout(800)
    await shot(page, 'onboarding-welcome.jpg')
  })

  test('account', async ({ page }) => {
    await setup(page, true)
    await page.goto('')
    const nav = page.locator('nav[aria-label="Hlavná navigácia"]')
    await expect(nav).toBeVisible({ timeout: 20000 })
    await nav.getByRole('button', { name: 'Môj účet' }).click()
    await page.getByTestId('account-settings').click()
    const sig = page.getByTestId('account-signature')
    await sig.scrollIntoViewIfNeeded()
    await expect(sig).toContainText(/verzia \d{1,2}\. \d{1,2}\. \d{4}/)
    await page.waitForTimeout(500)
    await shot(page, 'account.jpg')
  })
})
