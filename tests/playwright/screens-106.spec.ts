import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 106: account screens with a faked Supabase (no request leaves for the project).
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const OUT_DIR = path.resolve('D:/AI/eventapp/docs/tasks/106')
fs.mkdirSync(OUT_DIR, { recursive: true })
const UID = '00000000-0000-4000-8000-000000000106'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'matej@example.com', aud: 'authenticated', user_metadata: {}, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }
const settings = { language: 'sk', pref_types: ['concert'], pref_subtypes: [], pref_genres: ['techno'], onboarding_done: true }
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
const shot = (page: Page, name: string) => page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css' })

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

async function open(page: Page, saved: unknown[] = []) {
  await page.addInitScript(init => {
    localStorage.clear()
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { language: 'sk', welcomeSeen: '1', accountId: UID, authUser: JSON.stringify({ id: UID, email: user.email }), 'fuzzer-auth': JSON.stringify(session) })
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, async r => {
    try { await r.fulfill({ response: await r.fetch({ url: PAGES + r.request().url().split('/eventapp/')[1] }) }) } catch { /* test ended */ }
  })
  await page.route(/\/auth\/v1\//, r => r.fulfill({ json: r.request().url().includes('/user') ? user : {} }))
  await page.route(/\/functions\/v1\//, r => r.fulfill({ status: 500, headers: { 'Access-Control-Allow-Origin': '*' }, json: { error: 'x' } }))
  await page.route(/\/rest\/v1\//, r => {
    if (r.request().method() !== 'GET') return r.fulfill({ status: 201, body: '' })
    const t = r.request().url().split('/rest/v1/')[1]!.split('?')[0]!
    return r.fulfill({ json: ({ favorite_venues: [{ venue_id: 'roxy' }], saved_events: saved, user_settings: [settings] } as Record<string, unknown>)[t] ?? [] })
  })
  await page.goto('#/ucet')
  await expect(id(page, 'account-preferences')).toBeVisible({ timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
}

test('rows and delete panel', async ({ page }) => {
  const data = await (await fetch(PAGES + 'events.json')).json()
  const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  const e = data.events.find((e: any) => e.date >= day && e.status === 'scheduled')
  await open(page, [{ event_id: e.id, event_date: e.date, venue_id: e.venue_id, title: e.title }])
  await id(page, 'account-settings').click()
  const order = await page.locator('[data-testid="settings-page"] [data-testid^="account-"]:not([data-testid="account-signature"])').evaluateAll(els => els.map(x => x.getAttribute('data-testid')))
  expect(order).toEqual(['account-download', 'account-terms', 'account-privacy', 'account-logout', 'account-delete'])
  await id(page, 'account-delete').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1000)
  await shot(page, '01-ucet-prihlaseny.jpg')
  await id(page, 'account-delete').click()
  await page.waitForTimeout(600)
  await shot(page, '02-zrusit-panel.jpg')
  // Server error: the panel stays, the phone's data stays
  await id(page, 'delete-confirm-top').click()
  await expect(id(page, 'delete-confirm').getByRole('alert')).toHaveText('Niečo sa nepodarilo. Skús to znova.')
  expect(await page.evaluate(() => localStorage.getItem('authUser'))).not.toBeNull()
  await id(page, 'delete-confirm-bottom').click()
  await expect(id(page, 'delete-confirm')).toHaveCount(0)
  await expect(id(page, 'settings-page')).toBeVisible()
})

test('iPhone home-screen app: panel and system sharing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(navigator, 'canShare', { value: (d: ShareData) => d.files![0]!.name.endsWith('.txt') })
    Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { (window as any).shared = [d.files![0]!.name, await d.files![0]!.text()] } })
  })
  await open(page)
  await id(page, 'account-settings').click()
  await id(page, 'account-download').click()
  await expect(id(page, 'file-ready')).toBeVisible({ timeout: 15000 })
  await page.waitForTimeout(600)
  await shot(page, '03-data-iphone-panel.jpg')
  await id(page, 'file-ready-top').click()
  await expect(id(page, 'file-ready')).toHaveCount(0)
  await expect(id(page, 'toast')).toHaveCount(0)
  const [name, text] = await page.evaluate(() => (window as any).shared)
  expect(name).toBe('fuzzer-data.txt')
  expect(JSON.parse(text).email).toBe('matej@example.com')
  expect(JSON.parse(text)).toMatchObject({ onboarding_done: true, notifications_sent: [], notification_devices_note: expect.any(String) }) // task 112
})
