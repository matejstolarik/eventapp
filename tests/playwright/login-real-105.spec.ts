import { test, expect, type Page } from '@playwright/test'

// Task 105: real login with a code and sync against the Supabase project. A test user is
// created through the admin API and always deleted at the end; no e-mail is sent (/otp is
// answered here, the code comes from admin generate_link). Runs only with
// VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and SB_SECRET in the environment.
const URL_ = process.env.VITE_SUPABASE_URL ?? ''
const SECRET = process.env.SB_SECRET ?? ''
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const EMAIL = `login105-${Date.now()}@example.com`
test.skip(!URL_ || !SECRET, 'needs the project keys in the environment')
test.use({ viewport: { width: 390, height: 844 } })

const headers = { apikey: SECRET, 'Content-Type': 'application/json' }
async function api(p: string, init: RequestInit = {}) {
  const r = await fetch(URL_ + p, { ...init, headers })
  if (!r.ok) throw new Error(`${p.split('?')[0]} ${r.status}`)
  return r.status === 204 ? null : r.json().catch(() => null)
}
let uid = ''
async function code(): Promise<string> {
  const r = await api('/auth/v1/admin/generate_link', { method: 'POST', body: JSON.stringify({ type: 'magiclink', email: EMAIL }) })
  uid = r.id ?? r.user?.id
  return r.email_otp
}
// Read as the logged-in test user (service_role has no grants on these tables)
let token = ''
async function rows(t: string) {
  const r = await fetch(`${URL_}/rest/v1/${t}?select=*`, { headers: { apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${token}` } })
  if (!r.ok) throw new Error(`${t} ${r.status}`)
  return r.json()
}
const id = (p: Page, t: string) => p.locator(`[data-testid="${t}"]`)

async function setup(page: Page, init: Record<string, string> = {}) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1'); localStorage.setItem('language', 'sk')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, init)
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, r => r.abort())
  await page.route(/\/auth\/v1\/otp/, r => r.fulfill({ json: {} }))
}
async function typeCode(page: Page) {
  await id(page, 'login-email').click()
  await id(page, 'login-email-input').fill(EMAIL)
  await page.keyboard.press('Enter')
  const c = await code()
  if (process.env.OTP_ANY_LENGTH) {
    // Only while the project sends longer codes than 6: the full code is put back into the request
    await page.route(/\/auth\/v1\/verify/, r => {
      const b = r.request().postDataJSON()
      return r.continue({ postData: JSON.stringify({ ...b, token: b.token === c.slice(0, 6) ? c : b.token }) })
    })
  } else expect(c, 'Supabase: Email OTP Length must be 6').toMatch(/^\d{6}$/)
  await id(page, 'login-code-input').fill(c === '000000' ? '111111' : '000000')
  await expect(page.getByRole('alert')).toHaveText('Kód nesedí. Skús to znova.', { timeout: 15000 })
  await id(page, 'login-code-input').fill(c.slice(0, 6))
}

test.afterAll(async () => { if (uid) await api(`/auth/v1/admin/users/${uid}`, { method: 'DELETE' }) })

test('new account, second phone, logout, deleted account', async ({ browser }) => {
  test.setTimeout(110000)
  const p1 = await (await browser.newContext()).newPage()
  await setup(p1)
  await p1.goto('')
  await expect(id(p1, 'welcome')).toBeVisible({ timeout: 20000 })
  await typeCode(p1)
  await expect(id(p1, 'onb-step-places')).toBeVisible({ timeout: 20000 })
  token = await p1.evaluate(() => JSON.parse(localStorage.getItem('fuzzer-auth')!).access_token)
  await id(p1, 'pref-place-roxy').click()
  await id(p1, 'onb-next').click()
  await id(p1, 'onb-step-skip').click()
  await id(p1, 'onb-skip-confirm-bottom').click()
  await expect(id(p1, 'onboarding')).toHaveCount(0)
  await expect.poll(async () => (await rows('user_settings'))[0]?.onboarding_done, { timeout: 15000 }).toBe(true)
  expect((await rows('favorite_venues')).map((r: any) => r.venue_id)).toEqual(['roxy'])
  const consents = await rows('consents')
  expect(consents.map((r: any) => `${r.kind} ${r.version}`).sort()).toEqual(['age_16 2026-12', 'privacy 2026-12', 'terms 2026-12'])
  const s = (await rows('user_settings'))[0]
  expect([s.language, Boolean(s.last_active_at)]).toEqual(['sk', true])

  // Second phone with data from before accounts; login from the event page
  const data = await (await fetch(PAGES + 'events.json')).json()
  const day = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  const [e1, e2] = data.events.filter((e: any) => e.date >= day && e.status === 'scheduled')
  const p2 = await (await browser.newContext()).newPage()
  await setup(p2, { welcomeSeen: '1', favorites: '["cross-club"]', going: JSON.stringify([e1.id, 'unknown-event']), preferences: '{"types":["dj"],"subtypes":[],"genres":["techno"]}' })
  await p2.goto(`#/akcia/${e2.id}`)
  await p2.getByRole('button', { name: 'Uložené', exact: true }).first().click({ timeout: 20000 })
  await typeCode(p2)
  await expect(id(p2, 'toast')).toHaveText(`Prihlásené ako ${EMAIL}`, { timeout: 20000 })
  await expect(id(p2, 'onboarding')).toHaveCount(0)
  expect(await p2.evaluate(() => location.hash)).toBe(`#/akcia/${e2.id}`)
  expect((await rows('saved_events')).map((r: any) => r.event_id).sort()).toEqual([e1.id, e2.id].sort())
  expect((await rows('favorite_venues')).map((r: any) => r.venue_id).sort()).toEqual(['cross-club', 'roxy'])
  expect((await rows('user_settings'))[0].pref_types).toEqual(['dj'])
  expect(await rows('consents')).toEqual(consents)

  // Logout keeps the account data and empties the phone
  await p2.goto('#/ucet')
  await id(p2, 'account-settings').click()
  await id(p2, 'account-logout').click()
  await id(p2, 'logout-confirm-top').click()
  await expect(id(p2, 'toast')).toHaveText('Odhlásené', { timeout: 15000 })
  expect(await p2.evaluate(() => [localStorage.getItem('favorites'), localStorage.getItem('fuzzer-auth')])).toEqual([null, null])
  expect(await rows('favorite_venues')).toHaveLength(2)

  // The account is deleted elsewhere: the first phone says the login expired
  await api(`/auth/v1/admin/users/${uid}`, { method: 'DELETE' })
  uid = '' // the rows go with the account: cascade, tests/supabase/rls_104.sql
  await p1.goto('#/miesto/cross-club')
  await p1.getByRole('button', { name: 'Pridať do obľúbených' }).click({ timeout: 20000 })
  await expect(id(p1, 'toast')).toContainText('Prihlásenie vypršalo', { timeout: 20000 })
})
