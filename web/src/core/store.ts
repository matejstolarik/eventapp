import type { Event, Language } from './types'
import { parseFilter, serializeFilter, FILTER_TYPES, type EventFilter, type FilterType } from './filter'
import { CULTURE_SUBTYPES, type CultureSubtype } from './eventType'
import type { ForYouPrefs } from './search'
import { getAuthUser, getGoingInfo, isLoggedIn, queueChange, setGoingInfo } from './account'

function safeGet(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function safeSet(key: string, value: string): void {
  try { localStorage.setItem(key, value) } catch { /* ignore */ }
}

// Task 105: favourites, saved events and preferences belong to an account. The phone
// keeps a copy (works offline) and an outbox of unsent changes (core/account.ts,
// core/sync.ts). Without a login the stored data stays, but reads as empty (7d.1).

function idSet(key: string): Set<string> {
  if (!isLoggedIn()) return new Set()
  const raw = safeGet(key)
  if (!raw) return new Set()
  try { return new Set(JSON.parse(raw) as string[]) } catch { return new Set() }
}

// ── Favorites ──────────────────────────────────────────────────────────────

export function getFavorites(): Set<string> { return idSet('favorites') }

export function isFavorite(venueId: string): boolean {
  return getFavorites().has(venueId)
}

export function setFavorite(venueId: string, on: boolean): void {
  if (!isLoggedIn()) return
  const favs = getFavorites()
  if (favs.has(venueId) === on) return
  if (on) favs.add(venueId); else favs.delete(venueId)
  safeSet('favorites', JSON.stringify([...favs]))
  queueChange(o => { o.fav[venueId] = on })
  notifyPreferencesChanged()
}

export function toggleFavorite(venueId: string): boolean {
  setFavorite(venueId, !isFavorite(venueId))
  return isFavorite(venueId)
}

// ── Going ──────────────────────────────────────────────────────────────────

export function getGoing(): Set<string> { return idSet('going') }

export function isGoing(eventId: string): boolean {
  return getGoing().has(eventId)
}

export function setGoing(event: Pick<Event, 'id' | 'date' | 'venue_id' | 'title'>, on: boolean): void {
  if (!isLoggedIn()) return
  const going = getGoing()
  if (going.has(event.id) === on) return
  const info = getGoingInfo()
  if (on) {
    going.add(event.id)
    info[event.id] = { event_date: event.date, venue_id: event.venue_id, title: event.title }
  } else {
    going.delete(event.id)
    delete info[event.id]
  }
  safeSet('going', JSON.stringify([...going]))
  setGoingInfo(info)
  queueChange(o => { o.going[event.id] = on })
}

export function toggleGoing(event: Pick<Event, 'id' | 'date' | 'venue_id' | 'title'>): boolean {
  setGoing(event, !isGoing(event.id))
  return isGoing(event.id)
}

// ── Language ───────────────────────────────────────────────────────────────

export function getStoredLanguage(): Language | null {
  const v = safeGet('language')
  if (v === 'sk' || v === 'cs' || v === 'en') return v
  return null
}

export function setStoredLanguage(lang: Language): void {
  safeSet('language', lang)
  queueChange(o => { o.language = true })
}

/** Task 072: first of cs / sk / en in the device's language list (in order), else en. */
export function pickLanguage(languages: readonly string[]): Language {
  for (const tag of languages) {
    const base = tag.toLowerCase().split(/[-_]/)[0]
    if (base === 'cs' || base === 'sk' || base === 'en') return base
  }
  return 'en'
}

export function detectLanguage(): Language {
  const stored = getStoredLanguage()
  if (stored) return stored
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language ?? '']
  return pickLanguage(langs)
}

// ── Events period ─────────────────────────────────────────────────────────

import type { Period } from './period'

export function getStoredPeriod(): Period | null {
  const raw = safeGet('eventsPeriod')
  if (!raw) return null
  try {
    const p = JSON.parse(raw) as Period
    if (p.type === 'custom') return null
    if (!p.type) return null
    return p
  } catch { return null }
}

export function setStoredPeriod(period: Period): void {
  if (period.type === 'custom') return
  safeSet('eventsPeriod', JSON.stringify(period))
}

// ── Shared user location (map → events) ───────────────────────────────────

let _lastKnownLocation: { lat: number; lng: number } | null = null

export function setLastKnownLocation(loc: { lat: number; lng: number } | null): void {
  _lastKnownLocation = loc
}

export function getLastKnownLocation(): { lat: number; lng: number } | null {
  return _lastKnownLocation
}

// ── Events chip filters ───────────────────────────────────────────────────

export function getStoredEventsFilters(): { forYou: boolean; isNew: boolean } {
  const raw = safeGet('eventsFilters')
  if (!raw) return { forYou: false, isNew: false }
  try {
    const f = JSON.parse(raw) as { forYou?: boolean; isNew?: boolean }
    return { forYou: Boolean(f.forYou), isNew: Boolean(f.isNew) }
  } catch { return { forYou: false, isNew: false } }
}

export function setStoredEventsFilters(filters: { forYou: boolean; isNew: boolean }): void {
  safeSet('eventsFilters', JSON.stringify(filters))
}

// ── Filter (task 075) ─────────────────────────────────────────────────────

/** One filter for Mapa and Akcie, kept until the user changes or clears it. */
export function getStoredFilter(): EventFilter {
  return parseFilter(safeGet('filter'))
}

export function setStoredFilter(f: EventFilter): void {
  safeSet('filter', serializeFilter(f))
}

// ── Last fetched ───────────────────────────────────────────────────────────

export function setLastFetched(): void {
  safeSet('eventsLastFetched', String(Date.now()))
}

export function getLastFetched(): Date | null {
  const raw = safeGet('eventsLastFetched')
  if (!raw) return null
  const ts = parseInt(raw, 10)
  return isNaN(ts) ? null : new Date(ts)
}

// ── Preferences (task 079) ────────────────────────────────────────────────

/** Pre teba preferences besides favourite venues (those stay in `favorites`). */
export interface Preferences {
  types: FilterType[]
  subtypes: CultureSubtype[]
  /** Umbrella music genres, at most MAX_PREF_GENRES */
  genres: string[]
}

export const MAX_PREF_GENRES = 5
export const EMPTY_PREFERENCES: Preferences = { types: [], subtypes: [], genres: [] }

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return EMPTY_PREFERENCES
  try {
    const p = JSON.parse(raw) as Partial<Preferences>
    const arr = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
    return {
      types: FILTER_TYPES.filter(t => arr(p.types).includes(t)),
      subtypes: CULTURE_SUBTYPES.filter(s => arr(p.subtypes).includes(s)),
      genres: arr(p.genres).slice(0, MAX_PREF_GENRES),
    }
  } catch { return EMPTY_PREFERENCES }
}

export function getPreferences(): Preferences {
  return isLoggedIn() ? parsePreferences(safeGet('preferences')) : EMPTY_PREFERENCES
}

export function setPreferences(p: Preferences): void {
  if (!isLoggedIn()) return
  safeSet('preferences', JSON.stringify(p))
  queueChange(o => { o.prefs = 'set' })
  notifyPreferencesChanged()
}

export const PREFERENCES_EVENT = 'eventapp:preferences'

/** Favourites or preferences changed: pages showing Pre teba recompute. */
export function notifyPreferencesChanged(): void {
  try { window.dispatchEvent(new Event(PREFERENCES_EVENT)) } catch { /* ignore */ }
}

// ── Onboarding (task 079) ─────────────────────────────────────────────────

/** Started after a login and not finished (app closed midway): open it again (7d.11).
 *  When it starts is decided in core/account.ts, shouldStartOnboarding. */
export function isOnboardingPending(): boolean {
  return getAuthUser() !== null && safeGet('onboardingPending') !== null
}

/** Mark the onboarding as started. */
export function setOnboardingPending(): void {
  safeSet('onboardingPending', '1')
}

export function setOnboardingDone(): void {
  safeSet('onboardingDone', '1')
  try { localStorage.removeItem('onboardingPending') } catch { /* ignore */ }
  queueChange(o => { o.onboarding = true })
}

/** Favourites + preferences in the shape isForYou takes. */
export function getForYouPrefs(): ForYouPrefs {
  return { favorites: getFavorites(), ...getPreferences() }
}
