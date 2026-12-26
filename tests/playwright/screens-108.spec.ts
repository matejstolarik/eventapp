import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 108: pink welcome screen, Skip confirmation, logged-out My account, Czech first.
const PAGES = process.env.PAGES_URL ?? 'https://app.fuzzer.cz/'
const OUT_DIR = path.resolve(process.env.OUT_DIR ?? 'D:/AI/eventapp/test-results/108')
fs.mkdirSync(OUT_DIR, { recursive: true })
const PINK = 'rgb(255, 77, 141)'
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1000)
  await page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css' })
}
const look = (page: Page) => page.evaluate(() => ({
  body: getComputedStyle(document.body).backgroundColor,
  theme: document.querySelector('meta[name="theme-color"]')!.getAttribute('content'),
}))
const LIGHT = { body: PINK, theme: '#FF4D8D' }
const DARK = { body: 'rgb(17, 17, 24)', theme: '#111118' }

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

/** `gate`: events.json waits for it, so the start-up state can be checked. */
async function open(page: Page, init: Record<string, string>, hash = '', gate?: Promise<void>) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { language: 'sk', ...init })
  await page.route('https://accounts.google.com/gsi/client', r => r.abort()) // task 114: our button (fallback)
  await page.route('**/events.json', async r => { await gate; await r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }) })
  await page.route(/\/img\//, async r => {
    try { await r.fulfill({ response: await r.fetch({ url: PAGES + r.request().url().split('/').slice(3).join('/') }) }) } catch { /* test ended */ }
  })
  await page.route(/\/(auth|rest)\/v1\//, r => r.fulfill({ json: {} }))
  await page.goto(hash)
}

test('welcome: pink from the start, skip panel, Back, Akcie', async ({ page }) => {
  // The page without the app's script: only index.html paints
  await page.route('**/src/main.tsx*', r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await open(page, {})
  expect(await look(page)).toEqual({ ...LIGHT })
  await page.unroute('**/src/main.tsx*')

  let go = () => {}
  const gate = new Promise<void>(r => { go = r })
  await page.unroute('**/events.json')
  await page.route('**/events.json', async r => { await gate; await r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }) })
  await page.reload()
  await expect(page.locator('#root > div')).toHaveCSS('background-color', PINK) // loading
  expect(await look(page)).toEqual(LIGHT)
  go()
  await expect(id(page, 'welcome')).toHaveCSS('background-color', PINK, { timeout: 20000 })
  expect(await look(page)).toEqual(LIGHT)
  await expect(id(page, 'login-email')).toHaveCSS('background-color', 'rgb(11, 10, 15)')
  await expect(id(page, 'login-google')).toHaveCSS('background-color', 'rgb(19, 19, 20)')
  await shot(page, '01-uvod.jpg')

  // E-mail stays dark, Back returns to pink
  await id(page, 'login-email').click()
  await expect(id(page, 'login-email-input')).toBeVisible()
  expect(await look(page)).toEqual(DARK)
  await page.goBack()
  await expect(id(page, 'login-email-input')).toHaveCount(0)
  expect(await look(page)).toEqual(LIGHT)

  const panel = id(page, 'welcome-skip-confirm')
  await id(page, 'welcome-skip').click()
  await expect(panel).toContainText('Pokračovať bez účtu?')
  await shot(page, '02-preskocit-panel.jpg')
  // Pink button, tap outside and Back close it; the welcome screen stays
  await id(page, 'welcome-skip-confirm-top').click()
  await expect(panel).toHaveCount(0)
  await id(page, 'welcome-skip').click()
  await page.waitForTimeout(400)
  await id(page, 'welcome-skip-confirm-backdrop').click({ position: { x: 100, y: 100 } })
  await expect(panel).toHaveCount(0)
  await page.goBack() // system Back opens it, the next one closes it
  await expect(panel).toBeVisible()
  await page.goBack()
  await expect(panel).toHaveCount(0)
  await expect(id(page, 'welcome')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('welcomeSeen'))).toBeNull()

  await page.goBack()
  await id(page, 'welcome-skip-confirm-bottom').click()
  await expect(id(page, 'welcome')).toHaveCount(0)
  await expect(panel).toHaveCount(0)
  await page.waitForSelector('text=Zoradiť', { timeout: 20000 })
  await expect(id(page, 'toast')).toHaveCount(0)
  expect(await look(page)).toEqual(DARK)
  await page.reload()
  await page.waitForSelector('text=Zoradiť', { timeout: 20000 })
  await expect(id(page, 'welcome')).toHaveCount(0)
  expect(await look(page)).toEqual(DARK)
})

test('drag down closes the panel', async ({ page }) => {
  await open(page, {})
  await id(page, 'welcome-skip').click({ timeout: 20000 })
  const panel = id(page, 'welcome-skip-confirm')
  await expect(panel).toBeVisible()
  await page.waitForTimeout(400)
  await panel.evaluate(el => {
    const fire = (type: string, y: number) => {
      const t = new Touch({ identifier: 1, target: el, clientX: 100, clientY: y })
      el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] }))
    }
    fire('touchstart', 600); fire('touchmove', 750)
    setTimeout(() => fire('touchend', 750), 100)
  })
  await expect(panel).toHaveCount(0)
  await expect(id(page, 'welcome')).toBeVisible()
})

test.describe('in-app browser', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0' })
  test('welcome without Google', async ({ page }) => {
    await open(page, {})
    await expect(id(page, 'login-email')).toHaveCSS('background-color', 'rgb(11, 10, 15)', { timeout: 20000 })
    await expect(id(page, 'login-google')).toHaveCount(0)
    await shot(page, '03-uvod-bez-google.jpg')
  })
})

test('Google error on the welcome screen is dark text', async ({ page }) => {
  await open(page, {}, '?error=server_error')
  await expect(id(page, 'welcome').getByRole('alert')).toHaveCSS('color', 'rgb(11, 10, 15)', { timeout: 20000 })
})

test('My account logged out, Settings', async ({ page }) => {
  await open(page, { welcomeSeen: '1' }, '#/ucet')
  await expect(id(page, 'account-login')).toBeVisible({ timeout: 20000 })
  expect(await look(page)).toEqual(DARK)
  await shot(page, '04-ucet-neprihlaseny.jpg')
  for (const size of [{ width: 320, height: 568 }, { width: 430, height: 932 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    const box = async (l: ReturnType<typeof id>) => (await l.boundingBox())!
    const h1 = await box(page.getByRole('heading', { name: 'Môj účet' })), nav = await box(page.locator('nav'))
    const block = await box(id(page, 'account-login-card').locator('> div'))
    const top = h1.y + h1.height
    expect((block.y + block.height / 2 - top) / (nav.y - top)).toBeCloseTo(0.45, 2)
    expect(block.y).toBeGreaterThan(top)
    expect(block.y + block.height).toBeLessThan(nav.y)
  }
  await id(page, 'account-login').click()
  await expect(id(page, 'login-sheet')).toBeVisible()
  expect(await look(page)).toEqual(DARK)
  await page.goBack()
  await expect(id(page, 'login-sheet')).toHaveCount(0)
  await id(page, 'account-settings').click()
  expect(await page.locator('[data-testid^="settings-lang-"]').allTextContents()).toEqual(['Čeština', 'Slovenčina', 'English'])
  await shot(page, '05-nastavenia.jpg')
})
