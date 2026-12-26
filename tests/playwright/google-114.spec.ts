import { test, expect, type Page } from '@playwright/test'
import crypto from 'crypto'
import path from 'path'

// Task 114: Google's own button. A faked Google script and a faked Supabase for the login
// itself; the real Google script for the look and for the address in Google's window
// (localhost:5173 must be an allowed origin of the client). Needs VITE_SUPABASE_* (any value).
// APP_URL = the live app instead of the dev server, PAGES_URL = source of the data.
const APP = process.env.APP_URL ?? ''
const PAGES = process.env.PAGES_URL ?? 'https://app.fuzzer.cz/'
const OUT = path.resolve('D:/AI/eventapp/docs/tasks/114')
const UID = '00000000-0000-4000-8000-000000000114'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'matej@example.com', aud: 'authenticated', user_metadata: { full_name: 'X', picture: 'y' }, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

async function setup(page: Page, init: Record<string, string> = {}, tokenOk = true) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { language: 'sk', ...init })
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  const calls: { token?: any; userData?: any; rows: Record<string, any[]> } = { rows: {} }
  await page.route(/\/auth\/v1\//, r => {
    if (r.request().url().includes('grant_type=id_token')) {
      calls.token = r.request().postDataJSON()
      return tokenOk ? r.fulfill({ json: session }) : r.fulfill({ status: 400, json: { code: 400, error_code: 'bad_id_token', msg: 'x' } })
    }
    if (r.request().method() === 'PUT') calls.userData = r.request().postDataJSON()
    return r.fulfill({ json: user })
  })
  await page.route(/\/rest\/v1\//, r => {
    const t = r.request().url().split('/rest/v1/')[1]!.split('?')[0]!
    if (r.request().method() === 'GET') return r.fulfill({ json: calls.rows[t] ?? [] })
    if (r.request().method() === 'POST') calls.rows[t] = [...(calls.rows[t] ?? []), ...[r.request().postDataJSON()].flat()]
    return r.fulfill({ status: 201, body: '' })
  })
  return calls
}
/** Stands in for Google's script: a button that returns a token at once. */
const fakeGsi = (page: Page) => page.route('https://accounts.google.com/gsi/client', r => r.fulfill({
  contentType: 'text/javascript', body: `window.google={accounts:{id:{
    initialize(o){window.__gsi=o}, renderButton(el,o){window.__btn=o;const b=document.createElement('button');b.textContent='G';b.id='fake-g';
      b.style.cssText='width:'+o.width+'px;height:40px';b.onclick=()=>{o.click_listener();window.__gsi.callback({credential:'tok'})};el.append(b)}}}}` }))

test('panel: login stays on the place and finishes the action', async ({ page }) => {
  await fakeGsi(page)
  const calls = await setup(page, { welcomeSeen: '1' })
  await page.goto(APP + '#/miesto/roxy')
  await page.locator('[data-testid="venue-heart"], button[aria-label*="obľúben" i]').first().click({ timeout: 20000 })
  await expect(id(page, 'login-sheet')).toBeVisible()
  const hash = new URL(page.url()).hash
  await page.locator('#fake-g').click()
  await expect(id(page, 'login-sheet')).toHaveCount(0, { timeout: 20000 })
  expect(new URL(page.url()).hash).toBe(hash)
  await expect(page.getByText('Prihlásené ako matej@example.com')).toBeVisible()
  expect(calls.rows.favorite_venues).toMatchObject([{ venue_id: 'roxy' }])
  expect(await page.evaluate(() => localStorage.getItem('favorites'))).toBe('["roxy"]')
  // Supabase gets the nonce, Google its hash; the name and photo are removed
  const g = await page.evaluate(() => (window as any).__gsi)
  expect(calls.token).toMatchObject({ provider: 'google', id_token: 'tok' })
  expect(crypto.createHash('sha256').update(calls.token.nonce).digest('hex')).toBe(g.nonce)
  expect(calls.userData.data).toEqual({ full_name: null, picture: null })
})

test('refused token shows the error, the button works again', async ({ page }) => {
  await fakeGsi(page)
  await setup(page, {}, false)
  await page.goto(APP)
  await page.locator('#fake-g').click({ timeout: 20000 })
  await expect(page.getByRole('alert')).toContainText('Prihlásenie cez Google sa nepodarilo')
  await expect(page.locator('#fake-g')).toBeVisible()
})

for (const ios of [false, true]) test(ios ? 'iPhone home screen: redirect' : 'script blocked: redirect', async ({ page }) => {
  let asked = 0
  await page.route('https://accounts.google.com/gsi/client', r => { asked++; return r.abort() })
  if (ios) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await setup(page)
  let left = ''
  await page.route(/\/auth\/v1\/authorize/, r => { left = r.request().url(); return r.fulfill({ body: 'google' }) })
  await page.goto(APP)
  await expect(id(page, 'login-google')).toHaveText('Pokračovať cez Google', { timeout: 20000 })
  await id(page, 'login-google').click()
  await expect.poll(() => left).toContain('provider=google')
  expect(new URL(left).searchParams.get('redirect_to')).toBe(new URL(APP || 'http://localhost:5173/').href)
  expect(asked > 0).toBe(!ios)
})

test('real Google: look and the address in its window', async ({ page, context }) => {
  await setup(page)
  await page.goto(APP)
  const frame = page.frameLocator('[data-testid="login-google-gsi"] iframe')
  await expect(id(page, 'login-google-gsi').locator('iframe')).toBeVisible({ timeout: 20000 })
  await expect(id(page, 'login-google')).toHaveCount(0)
  await expect(frame.getByRole('button')).toBeVisible()
  await page.waitForTimeout(1500)
  const box = await id(page, 'login-google-gsi').locator('iframe').boundingBox()
  console.log('GSI', JSON.stringify(box), '|', await frame.getByRole('button').innerText())
  await page.screenshot({ path: path.join(OUT, '02-uvod-google.jpg'), type: 'jpeg', quality: 80, scale: 'css' })
  const [popup] = await Promise.all([context.waitForEvent('page'), frame.getByRole('button').click()])
  await popup.waitForLoadState('networkidle').catch(() => {})
  await popup.waitForTimeout(1500)
  const text = (await popup.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400)
  console.log('POPUP', new URL(popup.url()).host, '|', text)
  expect(text).not.toContain('supabase.co')
})
