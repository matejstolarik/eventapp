import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 105: login screens with a faked Supabase (no request leaves for the project).
// Real events.json from Pages. Needs VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY for the dev server (any value).
const PAGES = process.env.PAGES_URL ?? 'https://app.fuzzer.cz/'
const OUT_DIR = path.resolve(process.env.OUT_DIR ?? 'D:/AI/eventapp/test-results/105')
fs.mkdirSync(OUT_DIR, { recursive: true })
const UID = '00000000-0000-4000-8000-000000000105'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'matej@example.com', aud: 'authenticated', user_metadata: {}, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }

async function setup(page: Page, init: Record<string, string> = {}, tables: Record<string, unknown> = {}) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('init105')) return
    sessionStorage.setItem('init105', '1')
    localStorage.clear()
    localStorage.setItem('language', 'sk')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, init)
  await page.route('https://accounts.google.com/gsi/client', r => r.abort()) // task 114: our button (fallback)
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/img\//, async r => {
    try { await r.fulfill({ response: await r.fetch({ url: PAGES + r.request().url().split('/').slice(3).join('/') }) }) } catch { /* test ended */ }
  })
  const otp = { status: 200, calls: 0 }
  await page.route(/\/auth\/v1\//, r => {
    if (r.request().url().includes('/otp')) { otp.calls++; return r.fulfill({ status: otp.status, json: otp.status === 200 ? {} : { code: otp.status, error_code: 'over_email_send_rate_limit', msg: 'x' } }) }
    if (r.request().url().includes('/verify')) {
      return r.request().postDataJSON().token === '123456' ? r.fulfill({ json: session })
        : r.fulfill({ status: 403, json: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } })
    }
    return r.fulfill({ status: 200, json: {} })
  })
  await page.route(/\/rest\/v1\//, r => {
    const t = r.request().url().split('/rest/v1/')[1]!.split('?')[0]!
    return r.request().method() === 'GET' ? r.fulfill({ json: tables[t] ?? [] }) : r.fulfill({ status: 201, body: '' })
  })
  return otp
}
const shot = (page: Page, name: string) => page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css' })
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
const SEEN = { welcomeSeen: '1' }
const LOGGED = { ...SEEN, authUser: JSON.stringify({ id: UID, email: user.email }), accountId: UID, 'fuzzer-auth': JSON.stringify(session) }

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

test('welcome, e-mail, code, back, resume, skip', async ({ page }) => {
  const otp = await setup(page)
  await page.goto('')
  await expect(id(page, 'welcome')).toBeVisible({ timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  await shot(page, '01-uvod.jpg')

  // Small print opens the document and Back returns
  await page.getByRole('button', { name: 'Podmienkami' }).click()
  await expect(id(page, 'legal-terms')).toContainText('Podmienky používania')
  await page.goBack()
  await expect(id(page, 'legal-terms')).toHaveCount(0)
  await expect(id(page, 'welcome')).toBeVisible()

  await id(page, 'login-email').click()
  await expect(id(page, 'login-email-input')).toBeFocused()
  await page.waitForTimeout(400)
  await shot(page, '02-email.jpg')
  await id(page, 'login-email-submit').click()
  await expect(page.getByRole('alert')).toHaveText('Zadaj e-mail.')
  await id(page, 'login-email-input').fill('zle@')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('napísaný správne')
  otp.status = 429
  await id(page, 'login-email-input').fill(' matej@example.com ')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('Priveľa pokusov')
  otp.status = 200
  await page.keyboard.press('Enter')
  await expect(id(page, 'login-step-code')).toBeVisible()
  await page.waitForTimeout(1500)
  await shot(page, '03-kod.jpg')

  // Back -> address kept; same address within 60 s sends nothing new
  const calls = otp.calls
  await page.goBack()
  await expect(id(page, 'login-email-input')).toHaveValue('matej@example.com')
  await id(page, 'login-email-submit').click()
  await expect(id(page, 'login-code-resend')).toContainText('Poslať znova o 0:')
  expect(otp.calls).toBe(calls)

  // The system closed the app: it opens on the code again
  await page.reload()
  await expect(id(page, 'login-step-code')).toBeVisible({ timeout: 20000 })
  await expect(id(page, 'login-step-code')).toContainText('matej@example.com')
  await id(page, 'login-code-input').fill('000000')
  await expect(page.getByRole('alert')).toHaveText('Kód nesedí. Skús to znova.')
  await expect(id(page, 'login-code-input')).toHaveValue('')

  await page.goBack(); await page.goBack()
  await expect(id(page, 'login-step-email')).toHaveCount(0)
  await id(page, 'welcome-skip').click()
  await id(page, 'welcome-skip-confirm-bottom').click() // task 108: a panel instead of the toast
  await expect(id(page, 'welcome')).toHaveCount(0)
  await expect(id(page, 'toast')).toHaveCount(0)
  await page.reload()
  await page.waitForSelector('text=Zoradiť', { timeout: 20000 })
  await expect(id(page, 'welcome')).toHaveCount(0)
})

test('panel over Akcie, account logged out', async ({ page }) => {
  await setup(page, { ...SEEN, favorites: '["roxy"]' })
  await page.goto('')
  await page.waitForSelector('text=Zoradiť', { timeout: 20000 })
  await page.getByRole('button', { name: 'Pre teba', exact: true }).nth(1).click()
  await expect(id(page, 'login-sheet')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1500)
  await shot(page, '04-panel.jpg')
  await id(page, 'login-sheet-close').click()
  await expect(id(page, 'login-sheet')).toHaveCount(0)
  await page.getByRole('button', { name: 'Môj účet' }).click()
  await expect(id(page, 'account-login-card')).toBeVisible()
  await expect(id(page, 'account-preferences')).toHaveCount(0)
  await page.waitForTimeout(600)
  await shot(page, '05-ucet-neprihlaseny.jpg')
})

test('account logged in, logout', async ({ page }) => {
  const data = await (await fetch(PAGES + 'events.json')).json()
  const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  const saved = data.events.filter((e: any) => e.date >= day && e.status === 'scheduled').slice(0, 2)
    .map((e: any) => ({ event_id: e.id, event_date: e.date, venue_id: e.venue_id, title: e.title }))
  await setup(page, LOGGED, {
    favorite_venues: [{ venue_id: 'roxy' }], saved_events: saved,
    user_settings: { pref_types: ['concert'], pref_subtypes: [], pref_genres: ['techno'], onboarding_done: true },
  })
  await page.goto('#/ucet')
  await expect(id(page, 'account-email')).toHaveText('matej@example.com', { timeout: 20000 })
  await expect(id(page, 'account-preferences')).toBeVisible()
  await expect(page.getByText(saved[0].title).last()).toBeVisible()
  await page.waitForTimeout(1200)
  await shot(page, '06-ucet-prihlaseny.jpg')
  await id(page, 'account-settings').click()
  await id(page, 'account-logout').click()
  await id(page, 'logout-confirm-top').click()
  await expect(id(page, 'toast')).toHaveText('Odhlásené')
  await expect(id(page, 'account-login-card')).toBeVisible()
  const left = await page.evaluate(() => Object.keys(localStorage))
  for (const k of ['favorites', 'going', 'preferences', 'authUser', 'accountId', 'fuzzer-auth', 'syncOutbox']) expect(left).not.toContain(k)
  expect(left).toEqual(expect.arrayContaining(['language', 'welcomeSeen']))
})

test('heart in Miesta: login finishes the tap, no onboarding', async ({ page }) => {
  await setup(page, SEEN)
  await page.goto('#/miesta')
  const heart = page.locator('button.m-press-stop, button[aria-label*="obľúben"]').first()
  await heart.click({ timeout: 20000 })
  await id(page, 'login-email').click()
  await id(page, 'login-email-input').fill('matej@example.com')
  await page.keyboard.press('Enter')
  await id(page, 'login-code-input').fill('123456')
  await expect(id(page, 'toast')).toHaveText('Prihlásené ako matej@example.com')
  await expect(id(page, 'onboarding')).toHaveCount(0)
  expect(await page.evaluate(() => location.hash)).toBe('#/miesta')
})

test('shared link skips the welcome screen; Google error opens the panel', async ({ page }) => {
  await setup(page)
  await page.goto('#/miesto/roxy')
  await expect(page.getByRole('heading', { name: /roxy/i }).first()).toBeVisible({ timeout: 20000 })
  await expect(id(page, 'welcome')).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem('loginPending', JSON.stringify({ via: 'google', kind: 'sheet', action: { kind: 'favorite', venueId: 'roxy' }, hash: '#/miesto/roxy', tabHash: '#/miesta', scroll: [], at: Date.now() })))
  await page.goto('?error=server_error&error_code=unexpected_failure')
  await expect(page.getByRole('alert')).toContainText('Prihlásenie cez Google sa nepodarilo', { timeout: 20000 })
  expect(await page.evaluate(() => location.search + location.hash)).toBe('#/miesto/roxy')
})
