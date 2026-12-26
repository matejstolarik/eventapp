import { describe, expect, it } from 'vitest'
import { buildExport, shareableFile, type ExportRows } from './accountData'
import { isIosStandalone } from './viewport'

const full: ExportRows = {
  user: { email: 'a@example.com', created_at: '2026-12-25T10:00:00Z' },
  favorites: [{ venue_id: 'roxy', created_at: '2026-12-25T10:01:00Z' }],
  saved: [{ event_id: 'e1', status: 'going', event_date: '2027-01-15', venue_id: 'roxy', title: 'Test', created_at: '2026-12-25T10:02:00Z' }],
  settings: { language: 'sk', pref_types: ['concert'], pref_subtypes: [], pref_genres: ['techno'], notify_enabled: false, onboarding_done: true, last_active_at: '2026-12-26T07:00:00Z' },
  consents: [{ kind: 'terms', version: '2026-12', accepted_at: '2026-12-25T10:00:00Z' }],
  devices: [],
  sent: [{ kind: 'test', event_id: 'e1', sent_at: '2026-12-26T07:30:00Z' }],
}

describe('buildExport', () => {
  it('has everything 7d.9 lists', () => {
    expect(buildExport(full, new Date('2026-12-26T08:00:00Z'))).toEqual({
      exported_at: '2026-12-26T08:00:00.000Z',
      email: 'a@example.com',
      account_created_at: '2026-12-25T10:00:00Z',
      favorite_venues: full.favorites,
      saved_events: full.saved,
      preferences: { types: ['concert'], subtypes: [], genres: ['techno'] },
      language: 'sk',
      last_active_at: '2026-12-26T07:00:00Z',
      onboarding_done: true,
      notifications_enabled: false,
      consents: full.consents,
      notification_devices: [],
      notification_devices_note: expect.stringContaining('delivery address'),
      notifications_sent: full.sent,
    })
  })
  it('account without settings: empty values, nothing invented', () => {
    const r = buildExport({ ...full, settings: null, favorites: [], saved: [] })
    expect(r.preferences).toEqual({ types: [], subtypes: [], genres: [] })
    expect(r.language).toBeNull()
    expect([r.last_active_at, r.onboarding_done, r.notifications_enabled]).toEqual([null, null, null])
    expect(r.favorite_venues).toEqual([])
  })
})

describe('shareableFile', () => {
  const nav = (ok: RegExp) => ({ canShare: (d?: ShareData) => ok.test(d!.files![0]!.name) })
  it('prefers .json, falls back to .txt with the same text', async () => {
    expect(shareableFile('{}', nav(/./))?.name).toBe('fuzzer-data.json')
    const txt = shareableFile('{"a":1}', nav(/\.txt$/))
    expect([txt?.name, txt?.type, txt?.size]).toEqual(['fuzzer-data.txt', 'text/plain', 7])
  })
  it('null when files cannot be shared', () => {
    expect(shareableFile('{}', nav(/^$/))).toBeNull()
    expect(shareableFile('{}', {})).toBeNull()
  })
})

describe('iPhone home-screen app', () => {
  it('only navigator.standalone === true', () => {
    const nav = globalThis.navigator as Navigator & { standalone?: boolean }
    expect(isIosStandalone()).toBe(false)
    Object.defineProperty(nav, 'standalone', { value: true, configurable: true })
    expect(isIosStandalone()).toBe(true)
    Object.defineProperty(nav, 'standalone', { value: false, configurable: true })
    expect(isIosStandalone()).toBe(false)
    delete nav.standalone
  })
})
