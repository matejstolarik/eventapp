import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

// Task 116: Pre teba as a sort, one ✦ on the image, floating tick, outside Prague (faked Supabase).
const PAGES = 'https://app.fuzzer.cz/'
const OUT_DIR = path.resolve('D:/AI/eventapp/docs/tasks/116')
fs.mkdirSync(OUT_DIR, { recursive: true })
const UID = '00000000-0000-4000-8000-000000000116'
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = { id: UID, email: 'test@example.com', aud: 'authenticated', user_metadata: {}, app_metadata: {}, created_at: '2026-12-25T00:00:00Z' }
const exp = Math.floor(Date.now() / 1000) + 86400
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: UID, exp })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user }
const FAVS = ['cross-club', 'fuchs2', 'jazz-republic']
const settings = { language: 'sk', pref_types: ['concert', 'dj'], pref_subtypes: [], pref_genres: ['techno', 'jazz'], onboarding_done: true }
const INIT = {
  language: 'sk', welcomeSeen: '1', accountId: UID, authUser: JSON.stringify({ id: UID, email: user.email }), 'fuzzer-auth': JSON.stringify(session),
  favorites: JSON.stringify(FAVS), preferences: JSON.stringify({ types: ['concert', 'dj'], subtypes: [], genres: ['techno', 'jazz'] }),
}
const id = (page: Page, t: string) => page.locator(`[data-testid="${t}"]`)
const shot = async (page: Page, name: string, wait = 1000) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(wait)
  await page.screenshot({ path: path.join(OUT_DIR, name), type: 'jpeg', quality: 80, scale: 'css' })
}

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
test.describe.configure({ mode: 'parallel' })

async function open(page: Page, hash: string, init: Record<string, string> = {}) {
  await page.addInitScript(init => {
    if (sessionStorage.getItem('i')) return
    sessionStorage.setItem('i', '1')
    for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v)
  }, { ...INIT, ...init })
  await page.route('https://accounts.google.com/gsi/client', r => r.abort())
  await page.route('**/events.json', async r => r.fulfill({ response: await r.fetch({ url: PAGES + 'events.json' }) }))
  await page.route(/\/img\//, async r => {
    try { await r.fulfill({ response: await r.fetch({ url: PAGES + r.request().url().split('/').slice(3).join('/') }) }) } catch { /* test ended */ }
  })
  await page.route(/\/auth\/v1\//, r => r.fulfill({ json: r.request().url().includes('/user') ? user : {} }))
  await page.route(/\/rest\/v1\//, r => {
    if (r.request().method() !== 'GET') return r.fulfill({ status: 201, body: '' })
    const t = r.request().url().split('/rest/v1/')[1]!.split('?')[0]!
    return r.fulfill({ json: ({ favorite_venues: FAVS.map(venue_id => ({ venue_id })), saved_events: [], user_settings: [settings] } as Record<string, unknown>)[t] ?? [] })
  })
  await page.goto(hash)
}
const rows = (page: Page) => page.locator('div[role="button"]')
const badges = (page: Page) => rows(page).evaluateAll(els => els.map(e => !!e.querySelector('[data-foryou-badge]')))
const count = (page: Page) => page.getByText(/^\d+ akci.* pre teba$/).last()

test('Pre teba sorts, hides nothing, another sort turns it off', async ({ page }) => {
  await open(page, '#/akcie', { selectedPeriod: JSON.stringify({ type: 'next7' }), eventsPeriod: JSON.stringify({ type: 'next7' }) })
  await expect(rows(page).first()).toBeVisible({ timeout: 20000 })
  // choose "7 dní" by hand when the stored key is different
  const periodBtn = page.getByRole('button', { name: /^(Dnes|7 dní|V noci)$/ }).last()
  if ((await periodBtn.innerText()).trim() !== '7 dní') {
    await periodBtn.click()
    await page.getByText('7 dní', { exact: true }).last().click()
    await page.waitForTimeout(600)
  }
  const sortBtn = page.getByRole('button', { name: /^Zoradiť/ })
  await expect(sortBtn).toContainText('dátum')
  const n = await rows(page).count(), text = await count(page).innerText()
  const marked = (await badges(page)).filter(Boolean).length
  expect(text).toMatch(new RegExp(`^${n} akci.*\\D${marked} pre teba$`))
  await shot(page, 'akcie-cas.jpg')

  const chip = page.getByRole('button', { name: 'Pre teba', exact: true }).last()
  await chip.click()
  await expect(sortBtn).toContainText('najlepšia zhoda')
  await page.waitForTimeout(500)
  expect(await rows(page).count()).toBe(n)
  expect(await count(page).innerText()).toBe(text)
  const b = await badges(page)
  expect(b.filter(Boolean).length).toBe(marked)
  expect(b.lastIndexOf(true)).toBe(marked - 1) // all ✦ first
  // ✦ is on the image, 5 px from its top left corner, and nowhere else in the row
  const pos = await rows(page).evaluateAll(els => els.flatMap(e => [...e.querySelectorAll('[data-foryou-badge]')].map(x => {
    const a = x.getBoundingClientRect(), i = e.children[0]!.getBoundingClientRect()
    return [a.x - i.x, a.y - i.y, a.width, a.height].map(Math.round).join()
  })))
  expect([...new Set(pos)]).toEqual(['5,5,18,18'])
  // Row and meta line heights are the same with and without ✦
  const geo = await rows(page).evaluateAll(els => els.map(e => {
    const meta = e.children[1]!.children[1]! as HTMLElement
    return `${e.getBoundingClientRect().height}/${meta.getBoundingClientRect().height}`
  }))
  expect(new Set(geo).size).toBe(1)
  await shot(page, 'akcie-pre-teba.jpg')

  await sortBtn.click()
  await page.getByRole('button', { name: 'veľkosť' }).click()
  await expect(sortBtn).toContainText('veľkosť')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('eventsFilters')!).forYou)).toBe(false)
  await chip.click()
  await expect(sortBtn).toContainText('najlepšia zhoda')
  await chip.click()
  await expect(sortBtn).toContainText('veľkosť') // the sort from before
})

test('preferences: floating tick, free space, toast only after a change', async ({ page }) => {
  await open(page, '#/ucet')
  const enter = async () => { await id(page, 'account-preferences').click(); await expect(id(page, 'preferences-page')).toBeVisible() }
  await expect(id(page, 'account-preferences')).toBeVisible({ timeout: 20000 })
  await page.waitForTimeout(1500) // first sync done
  await enter()
  const tick = id(page, 'preferences-done')
  const top = (await tick.boundingBox())!
  await id(page, 'preferences-page').evaluate(e => { e.scrollTop = e.scrollHeight })
  await page.waitForTimeout(300)
  const box = (await tick.boundingBox())!
  expect(box).toEqual(top)
  expect([box.width, box.height, 390 - box.x - box.width, 844 - box.y - box.height]).toEqual([52, 52, 16, 32])
  const last = (await page.locator('[data-testid^="pref-place-"]').last().boundingBox())!
  expect(Math.round(box.y - last.y - last.height)).toBe(12)
  await shot(page, 'preferencie-koniec.jpg')

  await tick.click()
  await expect(id(page, 'account-preferences')).toBeVisible()
  await page.waitForTimeout(400)
  await expect(id(page, 'toast')).toHaveCount(0)

  await enter()
  await id(page, 'pref-place-roxy').click()
  await tick.click()
  await expect(id(page, 'toast')).toHaveText('Uložené')
  await page.waitForTimeout(3300)
  await expect(id(page, 'toast')).toHaveCount(0)
  await enter()
  await id(page, 'pref-place-roxy').click()
  await page.goBack()
  await expect(id(page, 'toast')).toHaveText('Uložené')
})

const DONE = {
  cs: 'Akce, které by tě mohly bavit, označíme . S tlačítkem Pro tebe uvidíš nejdřív to, co ti sedí.',
  sk: 'Akcie, ktoré by ťa mohli baviť, označíme . S tlačidlom Pre teba uvidíš najprv to, čo ti sedí.',
  en: "We'll mark events you might like with . With the For you button, you'll see what suits you first.",
}
for (const lang of ['cs', 'sk', 'en'] as const) {
  test(`onboarding done text: ${lang}`, async ({ page }) => {
    settings.language = lang
    await open(page, '?dbg=onboarding', { language: lang })
    for (const step of ['places', 'types', 'genres']) {
      await expect(id(page, `onb-step-${step}`)).toBeVisible({ timeout: 20000 })
      await page.waitForTimeout(400)
      await id(page, 'onb-next').click()
    }
    const p = id(page, 'onb-done-for-you').locator('p')
    await expect(p).toBeVisible()
    expect((await p.innerText()).replace(/\s+/g, ' ')).toBe(DONE[lang])
    // the full stop never starts a line on its own
    for (let width = 320; width <= 430; width += 5) {
      await page.setViewportSize({ width, height: 844 })
      const gap = await p.evaluate(el => {
        const icon = el.querySelector('[data-testid="text-sparkle"]')!, dot = document.createRange()
        const text = icon.nextSibling!
        dot.setStart(text, 0); dot.setEnd(text, 1)
        return [dot.toString(), Math.abs(dot.getBoundingClientRect().x - icon.getBoundingClientRect().right) < 2]
      })
      expect(gap, String(width)).toEqual(['.', true])
    }
    await page.setViewportSize({ width: 390, height: 844 })
    if (lang === 'sk') await shot(page, 'onboarding-hotovo.jpg')
  })
}

test.describe('outside Prague', () => {
  test.use({ geolocation: { latitude: 49.1951, longitude: 16.6068 }, permissions: ['geolocation'] })

  test('map stays, no rotation, distance sort refused', async ({ page }) => {
    await open(page, '#/mapa')
    await page.waitForFunction(() => (window as any).__map?.loaded(), null, { timeout: 30000 })
    const state = () => page.evaluate(() => {
      const m = (window as any).__map
      return { lng: m.getCenter().lng, lat: m.getCenter().lat, zoom: m.getZoom(), bearing: m.getBearing() }
    })
    const before = await state()
    expect([+before.lng.toFixed(3), +before.lat.toFixed(3), Math.abs(before.bearing)]).toEqual([14.421, 50.088, 0])
    expect(await page.evaluate(() => { const m = (window as any).__map; return [m.dragRotate.isEnabled(), m.touchZoomRotate._touchRotate.isEnabled(), m.touchZoomRotate._touchZoom.isEnabled(), m.touchPitch.isEnabled()] })).toEqual([false, false, true, true])
    await page.getByRole('button', { name: 'Moja poloha' }).click()
    await expect(id(page, 'toast')).toHaveText('Si mimo Prahy.')
    await shot(page, 'mapa-mimo-prahy.jpg', 700)
    expect(await state()).toEqual(before)

    await page.goto('#/akcie')
    const sortBtn = page.getByRole('button', { name: /^Zoradiť/ })
    await expect(sortBtn).toContainText('čas')
    await page.waitForTimeout(3300) // the first toast is gone
    await sortBtn.click()
    await page.getByRole('button', { name: 'vzdialenosť' }).click()
    await expect(id(page, 'toast')).toHaveText('Si mimo Prahy.')
    await expect(sortBtn).toContainText('čas')
  })
})
