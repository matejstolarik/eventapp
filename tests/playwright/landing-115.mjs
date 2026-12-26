// Task 115: checks of the landing page (popis.md part 9).
//   python landing/build.py && node tests/playwright/landing-115.mjs          local build + comparison with the template
//   BASE=https://fuzzer.cz node tests/playwright/landing-115.mjs              live site
// Writes the task screenshots; QR code pictures go to OUT for decoding.
import { createServer } from 'node:http'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, dirname, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..')
const { chromium } = createRequire(join(ROOT, 'web/package.json'))('@playwright/test')
const DIST = join(ROOT, 'landing/dist'), SHOTS = join(ROOT, 'docs/tasks/115')
const OUT = process.env.OUT ?? join(ROOT, 'test-results/landing-115')
mkdirSync(OUT, { recursive: true }); mkdirSync(SHOTS, { recursive: true })
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }
let base = process.env.BASE, server
if (!base) {
  server = createServer((q, r) => {
    let p = join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname))
    if (!extname(p)) p = join(p, 'index.html')
    if (!existsSync(p)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TYPES[extname(p)] }).end(readFileSync(p))
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}`
}
let failed = 0
const ok = (c, name, info = '') => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`) }
const LANG = { cs: '/', sk: '/sk/', en: '/en/' }
const PAGES = Object.values(LANG).flatMap(b => [b, `${b}podminky/`, `${b}soukromi/`])
const norm = s => s.replace(/\s+/g, ' ').trim()
// at most 5 pages at once; results are printed as they finish
const each = async (list, fn) => { const q = [...list]; await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) await fn(q.shift()) })) }
const cross = (a, b) => a.flatMap(x => b.map(y => [x, y]))
const browser = await chromium.launch()
const open = async (path, opt = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opt })
  const page = await ctx.newPage(); page.errors = []; page.hosts = new Set()
  page.on('request', r => { const u = new URL(r.url()); if (u.protocol.startsWith('http')) page.hosts.add(u.host) })
  page.on('console', m => m.type() === 'error' && page.errors.push(m.text())); page.on('pageerror', e => page.errors.push(String(e)))
  page.res = await page.goto(path.includes('://') ? path : base + path, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  return page
}

// 1. all pages: status, own domain only, no storage, no errors
const hosts = new Set()
await each(PAGES, async p => {
  const page = await open(p)
  for (let y = 0; y < 4000; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(60) }
  page.hosts.forEach(h => hosts.add(h))
  const st = await page.evaluate(() => document.cookie.length + localStorage.length + sessionStorage.length)
  const cookies = (await page.context().cookies()).length
  ok(page.res.status() === 200 && !st && !cookies && !page.errors.length, `page ${p}`, `HTTP ${page.res.status()}, cookies ${cookies}, storage ${st}, errors ${page.errors.length} ${page.errors.join('|')}`)
  await page.context().close()
})
ok(hosts.size === 1 && hosts.has(new URL(base).host), 'requested hosts', [...hosts].join(', '))

// 2. texts of popis.md part 3
const rows = readFileSync(join(ROOT, 'docs/design/web/popis.md'), 'utf8').split('## 3. Texty')[1].split('\n## 4')[0]
  .split('\n').filter(l => l.startsWith('|')).slice(2).map(l => l.split('|').slice(1, -1).map(c => c.trim()))
for (const [i, lang] of Object.keys(LANG).entries()) {
  const page = await open(LANG[lang], { reducedMotion: 'reduce' })
  const text = norm(await page.evaluate(() => { document.querySelectorAll('.sr').forEach(e => e.remove()); return document.querySelector('.page').innerText }))
  const miss = []
  for (const r of rows) for (const part of (r[0] === 'Odznaky' || r[0] === 'Pätička odkazy' ? r[i + 1].split(', ') : [r[i + 1].replace(' / ', ' ')]))
    if (!text.includes(norm(part))) miss.push(`${r[0]}: ${part}`)
  ok(!miss.length, `texts ${lang}`, miss.join(' ; ') || `${rows.length} rows`)
  await page.context().close()
}

// 3. widths: no overflow, targets >= 44 px
await each(cross(['/', '/sk/', '/en/', '/podminky/', '/en/soukromi/'], [320, 390, 768, 899, 901, 1024, 1280, 1920]), async ([p, width]) => {
  const page = await open(p, { viewport: { width, height: 844 }, reducedMotion: 'reduce' })
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const text = [...document.querySelectorAll('h1,h2,p,.cta,header,footer a,.so span')].filter(e => e.getClientRects().length && !e.closest('.ph'))
      .filter(e => { const b = e.getBoundingClientRect(); return b.left < -0.5 || b.right > vw + 0.5 }).map(e => e.tagName + ':' + e.textContent.slice(0, 20))
    const small = [...document.querySelectorAll('a,button')].filter(e => e.getClientRects().length).map(e => [e.textContent, e.getBoundingClientRect()])
      .filter(([, b]) => b.width < 44 || b.height < 44).map(([t, b]) => `${t} ${Math.round(b.width)}x${Math.round(b.height)}`)
    return { over: document.documentElement.scrollWidth - vw, text, small }
  })
  ok(r.over <= 0 && !r.text.length && !r.small.length, `layout ${p} ${width}`, JSON.stringify(r))
  await page.context().close()
})

// 4. everything visible without script and with reduced motion
for (const [name, opt] of [['no script', { javaScriptEnabled: false }], ['reduced motion', { reducedMotion: 'reduce' }]]) {
  const page = await open('/', opt)
  // Locator evaluate also works with page scripts disabled
  const r = await page.locator('html').evaluate(root => ({
    m: root.classList.contains('m'),
    hidden: [...document.querySelectorAll('h1 i,h2 i,.wr span,.cta,.so span,.ph,.end,.qr path,.pin,.r,.v,footer p')].filter(e => {
      for (let n = e; n && n !== root; n = n.parentElement) if (getComputedStyle(n).opacity < 0.2 && !n.closest('.cnt')) return true
      const s = getComputedStyle(e); return s.translate !== 'none' && !e.closest('.ph')
    }).length,
    running: document.getAnimations().filter(a => a.playState === 'running').length,
  }))
  ok(!r.m && !r.hidden && !r.running, name, JSON.stringify(r))
  await page.context().close()
}

// 5. motion: runs, the switch stops it, keyboard focus is visible, language is a plain link
{
  const page = await open('/')
  await page.waitForTimeout(500)
  const run = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)
  const before = await run(); await page.locator('.mo').click(); await page.waitForTimeout(1500)
  ok(before > 0 && await run() === 0, 'animation switch', `${before} -> ${await run()}, button "${await page.locator('.mo').innerText()}"`)
  await page.reload(); await page.keyboard.press('Tab')
  ok(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle === 'solid'), 'visible focus', await page.evaluate(() => document.activeElement.textContent))
  for (const [l, href] of [['SK', '/sk/'], ['EN', '/en/'], ['CS', '/']]) {
    await page.locator('header nav a', { hasText: l }).click(); await page.waitForURL(base + href)
    ok(await page.evaluate(() => document.documentElement.lang) === l.toLowerCase() && await page.locator('header nav a[aria-current]').innerText() === l, `language ${l}`)
  }
  for (const [i, h] of [[0, '/podminky/'], [1, '/soukromi/']]) {
    await page.locator('footer a').nth(i).click(); await page.waitForURL(base + h)
    ok(await page.locator('main h1').isVisible(), `footer link ${h}`, await page.locator('main h1').innerText())
    await page.locator('.back').click(); await page.waitForURL(base + '/')
  }
  await page.context().close()
}

// 6. QR codes; the approved animation settles about 1.9 s after the section comes into view
for (const lang of Object.keys(LANG)) {
  const page = await open(LANG[lang], { deviceScaleFactor: 2 })
  await page.locator('.end').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.waitForTimeout(2500)
  await page.locator('.qb > div').screenshot({ path: join(OUT, `qr-${lang}.png`) })
  await page.context().close()
}

// 7. same picture as the approved template (motion off)
if (server) await each(cross(Object.keys(LANG), [390, 1024, 1280]), async ([lang, width]) => {
  const opt = { viewport: { width, height: 900 }, reducedMotion: 'reduce' }
  const a = await open(LANG[lang], opt), b = await open(pathToFileURL(join(ROOT, 'docs/design/web/predloha.html')).href, opt)
  if (lang !== 'cs') await b.locator(`.page:not([hidden]) [data-go=${lang}]`).click()
  await b.evaluate(() => document.activeElement?.blur()); await b.mouse.move(0, 0)
  const [x, y] = await Promise.all([a, b].map(p => p.waitForTimeout(400).then(() => p.screenshot({ fullPage: true }))))
  writeFileSync(join(OUT, `new-${lang}-${width}.png`), x); writeFileSync(join(OUT, `tpl-${lang}-${width}.png`), y)
  await a.context().close(); await b.context().close()
})

// 8. task screenshots (animations settled)
for (const [name, p, width, height] of [['01-cs-390', '/', 390, 844], ['02-cs-1280', '/', 1280, 800], ['03-podminky-390', '/podminky/', 390, 844]]) {
  const page = await open(p, { viewport: { width, height }, reducedMotion: 'reduce' })
  await page.screenshot({ path: join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 80, fullPage: name !== '03-podminky-390' })
  await page.context().close()
}
await browser.close(); server?.close()
console.log(failed ? `${failed} FAILED` : 'all ok')
process.exit(failed ? 1 : 0)
