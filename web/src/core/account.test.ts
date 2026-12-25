import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  KEY, badCodeKind, canReuseCode, claimDevice, clearSent, countdown, digitsOf, errorKind, getOutbox, hideGoogle, isEmailShape,
  isInAppBrowser, isOutboxEmpty, lsGet, lsSet, mergeServer, resolveAnonGoing, setAuthUser, shouldShowWelcome, shouldStartOnboarding,
  CODE_VALID_MS, HIDE_GOOGLE_ON_IOS_HOME_SCREEN, type Outbox,
} from './account'
import { getFavorites, getGoing, getPreferences, isOnboardingPending, setGoing, setOnboardingDone, setOnboardingPending, toggleFavorite } from './store'
import { parseAuthReturn, type LoginPending } from './authReturn'
import { parseMarkdown } from './markdown'

function fakeStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}
beforeEach(() => { vi.stubGlobal('localStorage', fakeStorage()) })

const A = { id: 'user-a', email: 'a@example.test' }
const info = { event_date: '2027-01-15', venue_id: 'roxy', title: 'T' }
const empty: Outbox = { fav: {}, going: {} }

describe('whose data is on the phone (7d.12)', () => {
  const anonymous = () => {
    lsSet('favorites', '["roxy","cross"]'); lsSet('going', '["e1"]')
    lsSet('preferences', '{"types":["dj"],"subtypes":[],"genres":["techno"]}')
  }
  it('data without an account goes to the first account', () => {
    anonymous()
    expect(claimDevice(A.id)).toBe('anonymous')
    const o = getOutbox()
    expect(o.fav).toEqual({ roxy: true, cross: true })
    expect(o.anonGoing).toEqual(['e1'])
    expect(o.prefs).toBe('ifEmpty')
    expect(o.language).toBe(true)
    expect(lsGet(KEY.owner)).toBe(A.id)
  })
  it('same account: unsent changes stay', () => {
    lsSet(KEY.owner, A.id); lsSet(KEY.outbox, '{"fav":{"roxy":false},"going":{}}'); lsSet('favorites', '["cross"]')
    expect(claimDevice(A.id)).toBe('same')
    expect(getOutbox().fav).toEqual({ roxy: false })
    expect(lsGet('favorites')).toBe('["cross"]')
  })
  it('other account: previous data deleted, nothing uploaded', () => {
    anonymous()
    lsSet(KEY.owner, 'user-b'); lsSet(KEY.outbox, '{"fav":{"roxy":true},"going":{"e1":true}}')
    lsSet('language', 'cs'); lsSet(KEY.welcomeSeen, '1'); lsSet('onboardingDone', '1')
    expect(claimDevice(A.id)).toBe('other')
    for (const k of ['favorites', 'going', 'preferences']) expect(lsGet(k)).toBeNull()
    const o = getOutbox()
    expect([o.fav, o.going, o.anonGoing, o.prefs]).toEqual([{}, {}, undefined, undefined])
    expect([lsGet('language'), lsGet(KEY.welcomeSeen), lsGet('onboardingDone')]).toEqual(['cs', '1', '1'])
  })
  it('without a login the stored data stays but is not shown and cannot change', () => {
    anonymous()
    expect(getFavorites().size + getGoing().size + getPreferences().types.length).toBe(0)
    expect(toggleFavorite('new')).toBe(false)
    expect(lsGet('favorites')).toBe('["roxy","cross"]')
    setAuthUser(A)
    expect([...getFavorites()]).toEqual(['roxy', 'cross'])
    setAuthUser(null)
  })
  it('changes of a logged-in user are queued with the event copy', () => {
    setAuthUser(A)
    toggleFavorite('roxy'); toggleFavorite('roxy')
    setGoing({ id: 'e1', date: '2027-01-15', venue_id: 'roxy', title: 'T' }, true)
    expect(getOutbox()).toMatchObject({ fav: { roxy: false }, going: { e1: true } })
    expect(JSON.parse(lsGet(KEY.goingInfo)!)).toEqual({ e1: info })
    setAuthUser(null)
  })
})

describe('merge', () => {
  it('past and unknown events are not uploaded', () => {
    const r = resolveAnonGoing({ ...empty, anonGoing: ['future', 'past'] }, {}, id => id === 'future' ? info : null)
    expect(r.outbox).toEqual({ fav: {}, going: { future: true } })
    expect(r.info).toEqual({ future: info })
  })
  const server = { favorites: ['roxy'], saved: [{ event_id: 's', ...info }], prefs: { types: ['concert'], subtypes: [], genres: [] } }
  it('account + phone are joined; removals not sent yet stay removed', () => {
    const m = mergeServer(server, { fav: { cross: true, roxy: false }, going: { p: true } }, { p: info })
    expect(m.favorites).toEqual(['cross'])
    expect(m.going).toEqual(['s', 'p'])
    expect(Object.keys(m.info)).toEqual(['s', 'p'])
  })
  it('preferences: the account wins, unsent ones stay', () => {
    expect(mergeServer(server, empty, {}).prefs).toEqual(server.prefs)
    expect(mergeServer(server, { ...empty, prefs: 'set' }, {}).prefs).toBeNull()
  })
  it('entries changed during the upload stay in the outbox', () => {
    const now: Outbox = { fav: { a: false, b: true }, going: {} }
    expect(clearSent(now, { fav: { a: true, b: true }, going: {} }).fav).toEqual({ a: false })
    expect(isOutboxEmpty(clearSent(now, now))).toBe(true)
  })
})

describe('who sees the welcome screen and the onboarding', () => {
  it('welcome: not logged in, not seen, no shared link', () => {
    expect(shouldShowWelcome({ loggedIn: false, seen: false, sharedLink: false })).toBe(true)
    expect(shouldShowWelcome({ loggedIn: true, seen: false, sharedLink: false })).toBe(false)
    expect(shouldShowWelcome({ loggedIn: false, seen: true, sharedLink: false })).toBe(false)
    expect(shouldShowWelcome({ loggedIn: false, seen: false, sharedLink: true })).toBe(false)
  })
  it('onboarding: from the welcome screen, account without types, not done, state known', () => {
    const fresh = { ok: true, hasTypes: false, onboardingDone: false }
    expect(shouldStartOnboarding('welcome', fresh)).toBe(true)
    expect(shouldStartOnboarding('sheet', fresh)).toBe(false)
    expect(shouldStartOnboarding('welcome', { ...fresh, hasTypes: true })).toBe(false)
    expect(shouldStartOnboarding('welcome', { ...fresh, onboardingDone: true })).toBe(false)
    expect(shouldStartOnboarding('welcome', { ...fresh, ok: false })).toBe(false)
  })
  it('closed midway → again; done is queued for the account', () => {
    setOnboardingPending()
    expect(isOnboardingPending()).toBe(false)
    setAuthUser(A)
    expect(isOnboardingPending()).toBe(true)
    setOnboardingDone()
    expect(isOnboardingPending()).toBe(false)
    expect(getOutbox().onboarding).toBe(true)
    setAuthUser(null)
  })
})

describe('login without Google', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
  const ig = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/22B83 Instagram 360.0.0.30.109'
  it('in-app browsers', () => {
    expect(isInAppBrowser(chrome)).toBe(false)
    expect(isInAppBrowser(ig)).toBe(true)
    expect(isInAppBrowser(chrome + ' [FB_IAB/Orca-Android;FBAV/480.0;]')).toBe(true)
  })
  it('iPhone home screen only with the switch, which is off', () => {
    expect(HIDE_GOOGLE_ON_IOS_HOME_SCREEN).toBe(false)
    expect(hideGoogle({ ua: 'x', iosStandalone: true })).toBe(false)
    expect(hideGoogle({ ua: 'x', iosStandalone: true }, true)).toBe(true)
    expect(hideGoogle({ ua: ig, iosStandalone: false })).toBe(true)
  })
})

describe('e-mail and code', () => {
  it('wrong or expired by the send time', () => {
    expect(badCodeKind(0, CODE_VALID_MS - 1)).toBe('wrong')
    expect(badCodeKind(0, CODE_VALID_MS)).toBe('expired')
  })
  it('digits from pasted text', () => {
    expect(digitsOf('123 456')).toBe('123456')
    expect(digitsOf('Fuzzer 2026: tvoj kód je 048213.')).toBe('048213')
    expect(digitsOf('12a')).toBe('12')
  })
  it('address shape, reuse within 60 s, countdown', () => {
    expect(['a@b.cz', 'a.b+c@d-e.co.uk'].every(isEmailShape)).toBe(true)
    expect(['a', 'a@b', 'a b@c.cz', 'a@b..cz', 'a@.cz'].some(isEmailShape)).toBe(false)
    expect(canReuseCode({ email: 'A@b.cz', sentAt: 0 }, 'a@b.cz', 59999)).toBe(true)
    expect(canReuseCode({ email: 'a@b.cz', sentAt: 0 }, 'a@b.cz', 60000)).toBe(false)
    expect([countdown(60000), countdown(44200), countdown(-5)]).toEqual(['1:00', '0:45', '0:00'])
  })
  it('error kinds', () => {
    expect(errorKind({ status: 429 }, true)).toBe('rate')
    expect(errorKind({ status: 403, code: 'otp_expired' }, true)).toBe('code')
    expect(errorKind({ status: 429 }, false)).toBe('offline')
    expect(errorKind({ status: 500 }, true)).toBe('generic')
  })
})

describe('return to the app', () => {
  const p: LoginPending = { via: 'google', kind: 'sheet', action: null, hash: '#/miesto/roxy', tabHash: '#/miesta', scroll: [], at: 1000 }
  it('Google: code, closed choice, failure', () => {
    expect(parseAuthReturn({ search: '?code=x', hash: '' }, p, 2000)).toMatchObject({ type: 'google-code', code: 'x', pending: p })
    expect(parseAuthReturn({ search: '?error=access_denied', hash: '' }, p, 2000)).toMatchObject({ type: 'google-error', cancelled: true })
    expect(parseAuthReturn({ search: '?error=server_error&error_code=unexpected_failure', hash: '' }, p, 2000)).toMatchObject({ cancelled: false })
    expect(parseAuthReturn({ search: '', hash: '#/akcie' }, p, 2000)).toBeNull()
  })
  it('code from an e-mail: while valid, not over a shared link', () => {
    const c: LoginPending = { ...p, via: 'code', email: 'a@b.cz' }
    expect(parseAuthReturn({ search: '', hash: '' }, c, 2000)?.type).toBe('email-code')
    expect(parseAuthReturn({ search: '', hash: '#/akcia/x' }, c, 2000)).toBeNull()
    expect(parseAuthReturn({ search: '', hash: '' }, c, 1000 + CODE_VALID_MS)).toBeNull()
  })
})

describe('markdown of docs/legal', () => {
  it('headings, paragraphs, lists, bold', () => {
    expect(parseMarkdown('# A\n\ntext\n**b** c\n\n## B\n- x\n- y').map(b => b.type)).toEqual(['h1', 'p', 'h2', 'ul'])
  })
})
