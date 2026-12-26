import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 110: the For-you icon inside texts, with a faked Supabase (no request leaves for the project).
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const OUT_DIR = path.resolve('D:/AI/eventapp/docs/tasks/110')
fs.mkdirSync(OUT_DIR, { recursive: true })
const UID = '00000000-0000-4000-8000-000000000107'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'matej@example.com', aud: 'authenticated', user_metadata: {}, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }
const settings = { language: 'sk', pref_types: [], pref_subtypes: [], pref_genres: [], onboarding_done: true }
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
    return r.fulfill({ json: ({ favorite_venues: [], saved_events: saved, user_settings: [settings] } as Record<string, unknown>)[t] ?? [] })
  })
  await page.goto(hash)
}

/** Icon: 1 em, pink, on the same line as the word before it. */
async function checkIcon(page: Page, box: string) {
  const icon = id(page, box).locator('[data-testid="text-sparkle"]')
  await expect(icon).toHaveCount(1)
  await expect(id(page, box)).not.toContainText(/\u2726|\{sparkle\}/)
  const r = await icon.evaluate(el => {
    const word = document.createRange()
    word.selectNodeContents(el.previousSibling!.previousSibling ?? el.previousSibling!)
    const w = word.getBoundingClientRect(), i = el.querySelector('svg')!.getBoundingClientRect()
    return { em: parseFloat(getComputedStyle(el.parentElement!).fontSize), h: i.height, off: (i.top + i.bottom - w.top - w.bottom) / 2, stroke: el.querySelector('svg')!.getAttribute('stroke') }
  })
  expect(r.h).toBeCloseTo(r.em, 1)
  expect(Math.abs(r.off)).toBeLessThan(2.5)
  expect(r.stroke).toBe('#FF4D8D')
}

test('My account logged out', async ({ page }) => {
  await open(page, {}, '#/ucet')
  await expect(id(page, 'account-login')).toBeVisible({ timeout: 20000 })
  await checkIcon(page, 'account-login-card')
  await shot(page, '01-ucet-neprihlaseny.jpg')
})

test('Pre teba without preferences', async ({ page }) => {
  await open(page, LOGGED, '')
  await page.waitForSelector('text=Zoradiť', { timeout: 20000 })
  await page.getByRole('button', { name: 'Pre teba', exact: true }).nth(1).click()
  await expect(id(page, 'for-you-setup').first()).toBeVisible()
  await checkIcon(page, 'for-you-setup')
  await shot(page, '02-pre-teba-bez-preferencii.jpg')
})

test('onboarding done', async ({ page }) => {
  await open(page, LOGGED, '?dbg=onboarding')
  await page.locator('[data-testid^="pref-place-"]').first().click({ timeout: 20000 })
  await id(page, 'onb-step-skip').click()
  await page.locator('[data-testid^="pref-type-"]').getByRole('button').first().click()
  for (let i = 0; i < 2 && await id(page, 'onb-done-for-you').count() === 0; i++) {
    await page.waitForTimeout(400)
    if (i === 0) await page.locator('[data-testid="onboarding"] button').last().click()
    else await id(page, 'onb-step-skip').click()
    await page.waitForTimeout(400)
  }
  await expect(id(page, 'onb-done-for-you')).toBeVisible()
  await checkIcon(page, 'onb-done-for-you')
  await shot(page, '03-onboarding-hotovo.jpg')
})
