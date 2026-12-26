// Task 116: how many events get ✦ (score >= 40) and how many score > 0, for sample profiles.
// Usage (from web/): node scripts/foryou-profiles.mjs <events.json> <now, e.g. 2026-12-26T12:00:00>
import fs from 'node:fs'
import { build } from 'esbuild'

const [file, at] = process.argv.slice(2)
const out = await build({
  stdin: { contents: "export * from './src/core/search'; export { getEventsForPeriod } from './src/core/period'", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'esm', define: { 'import.meta.env.BASE_URL': '"/"' },
})
const core = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].contents).toString('base64'))
const data = JSON.parse(fs.readFileSync(file, 'utf8'))
const now = new Date(at)
const favs = ['cross-club', 'fuchs2', 'jazz-republic']
for (const id of favs) if (!data.venues.some(v => v.id === id)) throw new Error(`unknown venue ${id}`)
const music = ['concert', 'dj'], genres = ['techno', 'jazz']
const profiles = {
  'a: 3 places': [favs, [], []],
  'b: 2 genres': [[], [], genres],
  'c: types + genres': [[], music, genres],
  'd: types + places': [favs, music, []],
  'e: types + genres + places': [favs, music, genres],
}
console.log('data', data.generated_at, 'now', at)
const rows = {}
for (const [name, [f, types, g]] of Object.entries(profiles)) {
  rows[name] = {}
  for (const type of ['today', 'weekend', 'next7']) {
    const evts = core.getEventsForPeriod(data.events, { type }, now)
    const scores = evts.map(e => core.forYouScore(e, { favorites: new Set(f), types, subtypes: [], genres: g }))
    rows[name][type] = `${scores.filter(s => s >= core.FOR_YOU_MIN_SCORE).length} / ${scores.filter(s => s > 0).length} of ${evts.length}`
  }
}
console.table(rows)
