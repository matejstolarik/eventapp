import { test, expect } from '@playwright/test'
import fs from 'fs'

// Task 106: delete-account function and "Download my data" against the Supabase project.
// Test users come from the admin API and are always deleted at the end; no e-mail is sent.
// Runs only with VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and SB_SECRET in the environment.
const URL_ = process.env.VITE_SUPABASE_URL ?? ''
const PUB = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
const SECRET = process.env.SB_SECRET ?? ''
const PAGES = 'https://matejstolarik.github.io/eventapp/'
const FN = `${URL_}/functions/v1/delete-account`
const TABLES = ['favorite_venues', 'saved_events', 'user_settings', 'consents', 'push_subscriptions', 'notifications_sent']
test.skip(!URL_ || !SECRET, 'needs the project keys in the environment')
test.use({ viewport: { width: 390, height: 844 } })
test.describe.configure({ mode: 'parallel' })

const created: string[] = []
async function admin(p: string, method = 'GET', body?: unknown) {
  return fetch(URL_ + p, { method, headers: { apikey: SECRET, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
}
const exists = async (id: string) => (await admin(`/auth/v1/admin/users/${id}`)).status === 200

/** A user with a row in every table a user can write to, logged in with a code. */
async function newUser(tag: string) {
  const email = `account106-${tag}-${Date.now()}@example.com`
  const u = await (await admin('/auth/v1/admin/users', 'POST', {
    email, email_confirm: true, user_metadata: { name: 'Test Name', full_name: 'Test Name', avatar_url: 'https://x.invalid/a.jpg', picture: 'https://x.invalid/a.jpg' },
  })).json()
  created.push(u.id)
  const link = await (await admin('/auth/v1/admin/generate_link', 'POST', { type: 'magiclink', email })).json()
  const r = await fetch(`${URL_}/auth/v1/verify`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'email', email, token: link.email_otp }) })
  const session = await r.json()
  expect(session.user?.id).toBe(u.id)
  const token: string = session.access_token
  const add = async (t: string, row: object) => {
    const r = await fetch(`${URL_}/rest/v1/${t}`, { method: 'POST', headers: { apikey: PUB, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: u.id, ...row }) })
    expect(r.status, t).toBe(201)
  }
  await add('favorite_venues', { venue_id: 'roxy' })
  await add('saved_events', { event_id: 'test-106', event_date: '2027-01-15', venue_id: 'roxy', title: 'Test 106' })
  await add('user_settings', { language: 'sk', pref_types: ['concert'], pref_genres: ['techno'] })
  await add('consents', { kind: 'terms', version: '2026-12' })
  await add('push_subscriptions', { platform: 'web', endpoint: 'https://push.invalid/106', user_agent: 'Test' })
  return { id: u.id as string, email, session, token }
}
async function counts(token: string) {
  return Promise.all(TABLES.map(async t => {
    const r = await fetch(`${URL_}/rest/v1/${t}?select=*`, { headers: { apikey: PUB, Authorization: `Bearer ${token}` } })
    expect(r.status, t).toBe(200)
    return ((await r.json()) as unknown[]).length
  }))
}
const call = (headers: Record<string, string>, body?: unknown, method = 'POST') =>
  fetch(FN, { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })

test.afterAll(async () => { for (const id of created) await admin(`/auth/v1/admin/users/${id}`, 'DELETE') })

test('function: only the caller, 401 without a login', async () => {
  const [a, b] = await Promise.all([newUser('a'), newUser('b')])
  // The trigger works for users written by Auth itself: no name or photo
  const meta = (await (await admin(`/auth/v1/admin/users/${a.id}`)).json()).user_metadata
  expect(Object.keys(meta ?? {}).filter(k => /name|picture|avatar/.test(k))).toEqual([])

  expect((await call({})).status).toBe(401)
  expect((await call({ apikey: PUB })).status).toBe(401)
  expect((await call({ apikey: PUB, Authorization: `Bearer ${PUB}` })).status).toBe(401)
  expect((await call({ apikey: PUB, Authorization: `Bearer ${a.token.slice(0, -4)}AAAA` })).status).toBe(401)
  expect([await exists(a.id), await exists(b.id)]).toEqual([true, true])
  expect(await counts(a.token)).toEqual([1, 1, 1, 1, 1, 0])

  // A names B in the request: A is deleted, B stays
  const r = await call({ apikey: PUB, Authorization: `Bearer ${a.token}` }, { user_id: b.id, id: b.id })
  expect([r.status, await r.json()]).toEqual([200, { deleted: true }])
  expect([await exists(a.id), await exists(b.id)]).toEqual([false, true])
  expect(await counts(a.token)).toEqual([0, 0, 0, 0, 0, 0])
  expect(await counts(b.token)).toEqual([1, 1, 1, 1, 1, 0])

  // Repeated after a lost answer: still a success
  expect((await call({ apikey: PUB, Authorization: `Bearer ${a.token}` })).status).toBe(200)
})

test('app: download my data, offline error, delete account', async ({ page, context }) => {
  test.setTimeout(60000)
  const u = await newUser('app')
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { language: 'sk', welcomeSeen: '1', accountId: u.id, authUser: JSON.stringify({ id: u.id, email: u.email }), 'fuzzer-auth': JSON.stringify(u.session) })
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/eventapp\/img\//, r => r.abort())
  const id = (t: string) => page.locator(`[data-testid="${t}"]`)
  await page.goto('#/ucet')
  await expect(id('account-email')).toHaveText(u.email, { timeout: 20000 })

  await id('account-settings').click()
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), id('account-download').click()])
  expect(dl.suggestedFilename()).toBe('fuzzer-data.json')
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'))
  expect(file).toMatchObject({
    email: u.email, account_created_at: u.session.user.created_at, language: 'sk',
    favorite_venues: [{ venue_id: 'roxy' }], saved_events: [{ event_id: 'test-106', event_date: '2027-01-15', title: 'Test 106' }],
    preferences: { types: ['concert'], subtypes: [], genres: ['techno'] },
    consents: [{ kind: 'terms', version: '2026-12' }], notification_devices: [{ platform: 'web', user_agent: 'Test' }],
  })
  await expect(id('toast')).toHaveText('Súbor fuzzer-data.json je stiahnutý')

  await id('account-delete').click()
  await expect(id('delete-confirm')).toContainText(u.email)
  await context.setOffline(true)
  await id('delete-confirm-top').click()
  await expect(id('delete-confirm').getByRole('alert')).toContainText('Si offline')
  expect(await page.evaluate(() => localStorage.getItem('favorites'))).toContain('roxy')
  await context.setOffline(false)
  await id('delete-confirm-top').click()
  await expect(id('toast')).toHaveText('Účet je zrušený', { timeout: 20000 })
  await expect(id('account-login-card')).toBeVisible()
  const left = await page.evaluate(() => Object.keys(localStorage))
  for (const k of ['favorites', 'going', 'preferences', 'authUser', 'accountId', 'fuzzer-auth', 'syncOutbox']) expect(left).not.toContain(k)
  expect(await exists(u.id)).toBe(false)
  expect(await counts(u.token)).toEqual([0, 0, 0, 0, 0, 0])
})
