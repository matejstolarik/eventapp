import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 107: My account and Settings with a faked Supabase (no request leaves for the project).
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const OUT_DIR = path.resolve('D:/AI/eventapp/docs/tasks/107')
fs.mkdirSync(OUT_DIR, { recursive: true })
const UID = '00000000-0000-4000-8000-000000000107'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'matej@example.com', aud: 'authenticated', user_metadata: {}, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }
const settings = { language: 'sk', pref_types: ['concert'], pref_subtypes: [], pref_genres: ['techno'], onboarding_done: true }
const LOGGED = { accountId: UID, authUser: JSON.stringify({ id: UID, email: user.email }), 'fuzzer-auth': JSON.stringify(session) }
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
const shot = async (page: Page, name: string, fullPage = false) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1000)
  await page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css', fullPage })
}

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

async function open(page: Page, init: Record<string, string>, hash: string, saved: unknown[] = []) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { language: 'sk', welcomeSeen: '1', ...init })
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, async r => {
    try { await r.fulfill({ response: await r.fetch({ url: PAGES + r.request().url().split('/eventapp/')[1] }) }) } catch { /* test ended */ }
  })
  await page.route(/\/auth\/v1\//, r => r.fulfill({ json: r.request().url().includes('/user') ? user : {} }))
  await page.route(/\/functions\/v1\//, r => r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, json: { deleted: true } }))
  await page.route(/\/rest\/v1\//, r => {
    if (r.request().method() !== 'GET') return r.fulfill({ status: 201, body: '' })
    const t = r.request().url().split('/rest/v1/')[1]!.split('?')[0]!
    return r.fulfill({ json: ({ favorite_venues: [{ venue_id: 'roxy' }], saved_events: saved, user_settings: [settings] } as Record<string, unknown>)[t] ?? [] })
  })
  await page.goto(hash)
}
const hash = (page: Page) => page.evaluate(() => location.hash)

test('logged in: both pages, back, language, logout', async ({ page }) => {
  const data = await (await fetch(PAGES + 'events.json')).json()
  const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  const saved = data.events.filter((e: any) => e.date >= day && e.status === 'scheduled').slice(0, 2)
    .map((e: any) => ({ event_id: e.id, event_date: e.date, venue_id: e.venue_id, title: e.title }))
  await open(page, LOGGED, '#/ucet', saved)
  await expect(id(page, 'account-preferences')).toBeVisible({ timeout: 20000 })
  for (const t of ['account-download', 'account-terms', 'account-privacy', 'account-logout', 'account-delete', 'account-signature']) await expect(id(page, t)).toHaveCount(0)
  // The e-mail stays 4 px under the heading, the button is 44 x 44
  const box = async (l: ReturnType<typeof id>) => (await l.boundingBox())!
  const h1 = await box(page.getByRole('heading', { name: 'Môj účet' })), mail = await box(id(page, 'account-email')), gear = await box(id(page, 'account-settings'))
  expect(Math.round(mail.y - h1.y - h1.height)).toBe(4)
  expect([gear.width, gear.height, gear.x + gear.width]).toEqual([44, 44, 374])
  await shot(page, '01-ucet-prihlaseny.jpg')

  await id(page, 'account-settings').click()
  await expect(id(page, 'settings-page')).toBeVisible()
  expect(await hash(page)).toBe('#/nastavenia')
  expect(await page.locator('[data-testid="settings-page"] button').evaluateAll(els => els.map(e => e.getAttribute('data-testid')))).toEqual([
    'settings-back', 'settings-lang-cs', 'settings-lang-sk', 'settings-lang-en',
    'account-download', 'account-terms', 'account-privacy', 'account-logout', 'account-delete'])
  for (const r of await page.locator('.m-press-row').all()) expect((await box(r)).height).toBe(52)
  const last = await box(id(page, 'account-delete')), sig = await box(id(page, 'account-signature').getByRole('img'))
  expect(Math.round(sig.y - last.y - last.height)).toBe(32)
  // The page scrolls inside its own box, so the window must be as high as the content for the whole page
  const h = await id(page, 'settings-page').evaluate(e => e.scrollHeight)
  await page.setViewportSize({ width: 390, height: Math.max(844, h) })
  await shot(page, '03-nastavenia-prihlaseny.jpg', true)
  await page.setViewportSize({ width: 390, height: 844 })

  await id(page, 'settings-lang-en').click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await id(page, 'settings-lang-sk').click()
  // Document over Settings: Back returns to Settings, the next Back to My account
  await id(page, 'account-terms').click()
  await expect(id(page, 'legal-terms')).toBeVisible()
  await page.goBack()
  await expect(id(page, 'legal-terms')).toHaveCount(0)
  await expect(id(page, 'settings-page')).toBeVisible()
  await page.goBack()
  await expect(id(page, 'settings-page')).toBeHidden()
  await expect(id(page, 'account-email')).toBeVisible()
  await id(page, 'account-settings').click()
  await id(page, 'settings-back').click()
  await expect(id(page, 'account-email')).toBeVisible()
  expect(await hash(page)).toBe('#/ucet')

  await id(page, 'account-settings').click()
  await id(page, 'account-logout').click()
  await id(page, 'logout-confirm-top').click()
  await expect(id(page, 'toast')).toHaveText('Odhlásené')
  await expect(id(page, 'account-login-card')).toBeVisible()
  await expect(id(page, 'settings-page')).toBeHidden()
  expect(await hash(page)).toBe('#/ucet')
})

test('opened right on Settings: arrow, deleted account', async ({ page }) => {
  await open(page, LOGGED, '#/nastavenia')
  await expect(id(page, 'account-delete')).toBeVisible({ timeout: 20000 })
  await id(page, 'settings-back').click()
  await expect(id(page, 'account-email')).toBeVisible()
  expect(await hash(page)).toBe('#/ucet')
  await id(page, 'account-settings').click()
  await page.reload()
  await id(page, 'account-delete').click()
  await id(page, 'delete-confirm-top').click()
  await expect(id(page, 'toast')).toHaveText('Účet je zrušený')
  await expect(id(page, 'account-login-card')).toBeVisible()
  await expect(id(page, 'settings-page')).toBeHidden()
  expect(await hash(page)).toBe('#/ucet')
})

test('logged out', async ({ page }) => {
  await open(page, {}, '#/ucet')
  await expect(id(page, 'account-login-card')).toBeVisible({ timeout: 20000 })
  await shot(page, '02-ucet-neprihlaseny.jpg')
  await id(page, 'account-settings').click()
  await expect(id(page, 'account-privacy')).toBeVisible()
  for (const t of ['account-download', 'account-logout', 'account-delete']) await expect(id(page, t)).toHaveCount(0)
  await shot(page, '04-nastavenia-neprihlaseny.jpg')
})
