import { beforeEach, describe, expect, it, vi } from 'vitest'

// Fake Supabase tables: enough of the query builder for core/sync.ts
type Row = Record<string, unknown>
const db: Record<string, Row[]> = {}
const PK: Record<string, string[]> = {
  favorite_venues: ['user_id', 'venue_id'], saved_events: ['user_id', 'event_id'], user_settings: ['user_id'], consents: ['user_id', 'kind', 'version'],
}
let failing = false
function from(table: string) {
  const rows = () => (db[table] ??= [])
  let op: () => unknown = () => null
  const filters: ((r: Row) => boolean)[] = []
  const match = (r: Row) => filters.every(f => f(r))
  const q = {
    select() { op = () => rows().filter(match); return q },
    delete() { op = () => { db[table] = rows().filter(r => !match(r)); return null }; return q },
    upsert(input: Row | Row[], o: { ignoreDuplicates?: boolean }) {
      op = () => {
        for (const n of [input].flat()) {
          const old = rows().find(r => PK[table]!.every(k => r[k] === n[k]))
          if (!old) rows().push({ ...(table === 'user_settings' ? { pref_types: [], pref_subtypes: [], pref_genres: [], onboarding_done: false } : {}), ...n })
          else if (!o.ignoreDuplicates) Object.assign(old, n)
        }
        return null
      }
      return q
    },
    eq(k: string, v: unknown) { filters.push(r => r[k] === v); return q },
    in(k: string, v: unknown[]) { filters.push(r => v.includes(r[k])); return q },
    order() { return q },
    maybeSingle() { const f = op; op = () => (f() as Row[])[0] ?? null; return q },
    then(ok: (v: unknown) => unknown) { return Promise.resolve(failing ? { data: null, error: { message: 'down' } } : { data: op(), error: null }).then(ok) },
  }
  return q
}
vi.mock('./supabase', () => ({ getClient: () => ({ from, auth: {} }) }))

import { claimDevice, getOutbox, isOutboxEmpty, lsGet, lsSet, setAuthUser } from './account'
import { syncNow, setSyncData, CONSENT_VERSION } from './sync'
import { getFavorites, getGoing, getPreferences, toggleFavorite } from './store'

beforeEach(() => {
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) })
  vi.stubGlobal('navigator', { onLine: true, languages: ['sk'] })
  for (const k of Object.keys(db)) delete db[k]
  failing = false
  const ev = (id: string, date: string) => ({ id, date, venue_id: 'roxy', title: id, start_time: '20:00', end_time: null, formats: [], sources: [] })
  setSyncData({ schema_version: 1, generated_at: '', venues: [], events: [ev('future', '2099-01-01'), ev('past', '2020-01-01')] } as never)
})
const login = (id: string) => { claimDevice(id); setAuthUser({ id, email: `${id}@example.test` }) }

describe('sync with the account', () => {
  it('first login uploads the phone, consents once, account preferences win', async () => {
    lsSet('favorites', '["cross"]'); lsSet('going', '["future","past"]'); lsSet('preferences', '{"types":["dj"],"subtypes":[],"genres":[]}')
    db.favorite_venues = [{ user_id: 'a', venue_id: 'roxy' }]
    db.user_settings = [{ user_id: 'a', pref_types: ['concert'], pref_subtypes: [], pref_genres: [], onboarding_done: false }]
    login('a')
    expect(await syncNow()).toEqual({ ok: true, hasTypes: true, onboardingDone: false })
    expect([...getFavorites()].sort()).toEqual(['cross', 'roxy'])
    expect([...getGoing()]).toEqual(['future'])
    expect(db.saved_events).toEqual([{ user_id: 'a', event_id: 'future', event_date: '2099-01-01', venue_id: 'roxy', title: 'future' }])
    expect(getPreferences().types).toEqual(['concert'])
    expect(db.user_settings![0]).toMatchObject({ language: 'sk', pref_types: ['concert'] })
    expect(db.consents!.map(r => `${r.kind} ${r.version}`)).toEqual(['terms', 'privacy', 'age_16'].map(k => `${k} ${CONSENT_VERSION}`))
    expect(isOutboxEmpty(getOutbox())).toBe(true)
    const first = JSON.stringify(db.consents)
    login('a'); await syncNow()
    expect(JSON.stringify(db.consents)).toBe(first)
  })
  it('account without preferences takes them from the phone', async () => {
    lsSet('preferences', '{"types":["dj"],"subtypes":[],"genres":["techno"]}')
    login('a')
    expect((await syncNow()).hasTypes).toBe(true)
    expect(db.user_settings![0]).toMatchObject({ pref_types: ['dj'], pref_genres: ['techno'] })
  })
  it('failed upload keeps everything and is repeated', async () => {
    lsSet('favorites', '["cross"]')
    login('a')
    failing = true
    expect((await syncNow()).ok).toBe(false)
    expect([...getFavorites()]).toEqual(['cross'])
    failing = false
    await syncNow()
    expect(db.favorite_venues).toEqual([{ user_id: 'a', venue_id: 'cross' }])
  })
  it('another account gets nothing from the previous one', async () => {
    login('a'); toggleFavorite('roxy'); await syncNow()
    toggleFavorite('cross') // not sent
    login('b'); await syncNow()
    expect(getFavorites().size).toBe(0)
    expect(db.favorite_venues).toEqual([{ user_id: 'a', venue_id: 'roxy' }])
  })
  it('saved event missing in events.json stays on the account and on the phone', async () => {
    db.saved_events = [{ user_id: 'a', event_id: 'gone', event_date: '2099-02-02', venue_id: 'roxy', title: 'gone' }]
    login('a'); await syncNow()
    expect(lsGet('going')).toBe('["gone"]')
    expect(db.saved_events).toHaveLength(1)
  })
})
