import { test, expect, webkit, devices, type Page, type Browser } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 093: Akcie screen on Android (Chromium, Pixel) and iPhone (WebKit,
// iPhone 15 Pro). Playwright does not emulate the home-screen mode nor real
// safe-area insets (env() = 0), so the iPhone check is: header offset >= inset,
// nav at the bottom edge, plus a simulated standalone gap (navigator.standalone
// + a window 59 px shorter than the screen) for the --app-gap logic.
// OUT_DIR can be overridden (e.g. for "before" comparison shots).
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const BASE = 'http://localhost:5173/eventapp/'
const OUT_DIR = path.resolve(process.env.OUT093 ?? 'D:/AI/eventapp/docs/tasks/093')
fs.mkdirSync(OUT_DIR, { recursive: true })

async function setup(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('language', 'sk')
    localStorage.setItem('onboardingDone', '1')
  })
  await page.route('**/events.json', async (route: any) =>
    route.fulfill({ response: await route.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, async (route: any) => {
    const rel = route.request().url().split('/eventapp/')[1]
    try { await route.fulfill({ response: await route.fetch({ url: PAGES + rel }) }) } catch { /* test ended */ }
  })
}

async function openEvents(page: Page) {
  await page.goto(BASE)
  await expect(page.locator('nav[aria-label="Hlavná navigácia"]')).toBeVisible({ timeout: 20000 })
  await page.waitForTimeout(1500)
}

async function layout(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;padding-top:env(safe-area-inset-top,0px)'
    document.body.appendChild(probe)
    const inset = parseFloat(getComputedStyle(probe).paddingTop) || 0
    probe.remove()
    const h1 = [...document.querySelectorAll('h1,h2,div')].find(e => e.textContent?.trim() === 'Akcie')
    const nav = document.querySelector('nav[aria-label="Hlavná navigácia"]')!.getBoundingClientRect()
    const root = document.getElementById('app-root')?.getBoundingClientRect()
    return { inset, titleTop: h1?.getBoundingClientRect().top ?? -1, navBottom: nav.bottom,
             rootBottom: root?.bottom ?? -1, innerH: innerHeight }
  })
}

test.describe('093', () => {
  test('events android', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setup(page)
    await openEvents(page)
    const l = await layout(page)
    expect(l.titleTop).toBeGreaterThanOrEqual(l.inset + 52 - 1)
    expect(l.navBottom).toBe(l.innerH - 28)
    await page.screenshot({ path: path.join(OUT_DIR, 'events-android.jpg'), type: 'jpeg', quality: 80, scale: 'css' })
  })

  test('events iphone (webkit)', async () => {
    test.setTimeout(90000)
    const browser: Browser = await webkit.launch()
    const { viewport: _v, ...iphone } = devices['iPhone 15 Pro']
    const ctx = await browser.newContext({ ...iphone, viewport: { width: 393, height: 852 }, screen: { width: 393, height: 852 } })
    const page = await ctx.newPage()
    await setup(page)
    await openEvents(page)
    const l = await layout(page)
    console.log('iphone layout', JSON.stringify(l))
    expect(l.titleTop).toBeGreaterThanOrEqual(l.inset + 52 - 1)
    expect(l.rootBottom).toBe(852)
    expect(l.navBottom).toBe(852 - 28)
    await page.screenshot({ path: path.join(OUT_DIR, 'events-iphone.jpg'), type: 'jpeg', quality: 80, scale: 'css' })

    // Simulated home-screen bug: window 59 px shorter than the display.
    const ctx2 = await browser.newContext({ ...iphone, viewport: { width: 393, height: 793 }, screen: { width: 393, height: 852 } })
    const p2 = await ctx2.newPage()
    await p2.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }))
    await setup(p2)
    await openEvents(p2)
    const l2 = await layout(p2)
    console.log('iphone standalone-sim layout', JSON.stringify(l2))
    expect(l2.rootBottom).toBe(852)          // root reaches the real display bottom
    expect(l2.navBottom).toBe(852 - 28)
    await browser.close()
  })
})
