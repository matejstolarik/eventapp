// Task 109: does window.open('javascript:...', '_blank', 'noopener') - what the event page
// does with ticket_url / source url - run a script in the app's origin? Local page only.
// Run from web/: node ../tests/security/js_url_109.mjs
import http from 'node:http'
import { createRequire } from 'node:module'
const { chromium, webkit, firefox } = createRequire(process.cwd() + '/')('@playwright/test')

const server = http.createServer((_q, r) => { r.setHeader('Content-Type', 'text/html'); r.end('<button>x</button>') }).listen(0)
const url = `http://localhost:${server.address().port}/`
const payload = "javascript:void(localStorage.setItem('ran','1'))"
for (const [name, type] of Object.entries({ chromium, webkit, firefox })) {
  try {
    const b = await type.launch()
    const p = await b.newPage()
    for (const [how, code] of Object.entries({
      'window.open noopener (EventPage)': `window.open(${JSON.stringify(payload)}, '_blank', 'noopener')`,
      'window.open without noopener (control)': `window.open(${JSON.stringify(payload)}, '_blank')`,
    })) {
      await p.goto(url)
      await p.evaluate(c => { localStorage.clear(); document.querySelector('button').onclick = () => (0, eval)(c) }, code)
      await p.click('button')
      await p.waitForTimeout(700)
      console.log(`${name} | ${how} | script ran: ${await p.evaluate(() => localStorage.getItem('ran') === '1')}`)
    }
    await b.close()
  } catch (e) { console.log(`${name} | not tested: ${e.message.split('\n')[0]}`) }
}
server.close()
