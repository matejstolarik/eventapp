// Task 105: the phone's copy <-> the account. Upload first, then download; the rules
// are in core/account.ts. Errors are silent: changes stay in the outbox for next time.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { EventsData } from './types'
import { isEventFinished } from './events'
import { getPreferences, notifyPreferencesChanged, detectLanguage } from './store'
import {
  KEY, LOCAL_CHANGE_EVENT, clearSent, getAuthUser, getGoingInfo, getOutbox, hasPrefs, isOutboxEmpty,
  lsGet, lsSet, mergeServer, resolveAnonGoing, setGoingInfo, setOutbox,
  type PrefRow, type SavedInfo, type SyncResult,
} from './account'
import { getClient } from './supabase'

/** Version of docs/legal/*.md the person agrees to (docs/legal/README.md). */
export const CONSENT_VERSION = '2026-12'

let eventsData: EventsData | null = null
/** events.json, needed to add date, venue and title to events saved before login. */
export function setSyncData(d: EventsData): void { eventsData = d }

function findSaved(id: string): SavedInfo | null {
  const e = eventsData?.events.find(x => x.id === id)
  if (!e) return null
  const v = eventsData!.venues.find(x => x.id === e.venue_id)
  if (isEventFinished(e, new Date(), v?.closing ?? null, v?.character ?? [])) return null
  return { event_date: e.date, venue_id: e.venue_id, title: e.title }
}

class SyncError extends Error { constructor(m: string, readonly code?: string) { super(m) } }

async function must<T>(q: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await q
  if (error) throw new SyncError(error.message, error.code)
  return data as T
}

interface SettingsRow { pref_types: string[]; pref_subtypes: string[]; pref_genres: string[]; onboarding_done: boolean }

function readSettings(c: SupabaseClient, uid: string): Promise<SettingsRow | null> {
  return must<SettingsRow | null>(c.from('user_settings')
    .select('pref_types, pref_subtypes, pref_genres, onboarding_done').eq('user_id', uid).maybeSingle())
}
function prefsOf(r: SettingsRow | null): PrefRow | null {
  return r ? { types: r.pref_types, subtypes: r.pref_subtypes, genres: r.pref_genres } : null
}

/** Stops when the person logged out or changed the account meanwhile. */
function assertOwner(uid: string): void {
  if (getAuthUser()?.id !== uid || lsGet(KEY.owner) !== uid) throw new SyncError('account changed')
}

async function push(c: SupabaseClient, uid: string): Promise<void> {
  if (eventsData && getOutbox().anonGoing?.length) {
    const r = resolveAnonGoing(getOutbox(), getGoingInfo(), findSaved)
    setGoingInfo(r.info)
    setOutbox(r.outbox)
  }
  const o = getOutbox()
  if (isOutboxEmpty(o)) return
  const ids = (m: Record<string, boolean>, on: boolean) => Object.keys(m).filter(k => m[k] === on)

  if (o.consentsAt) {
    // Same version again: the row exists, nothing is added (primary key)
    await must(c.from('consents').upsert(
      ['terms', 'privacy', 'age_16'].map(kind => ({ user_id: uid, kind, version: CONSENT_VERSION, accepted_at: o.consentsAt })),
      { onConflict: 'user_id,kind,version', ignoreDuplicates: true }))
  }
  const favOn = ids(o.fav, true), favOff = ids(o.fav, false)
  if (favOn.length) await must(c.from('favorite_venues').upsert(favOn.map(venue_id => ({ user_id: uid, venue_id })), { onConflict: 'user_id,venue_id', ignoreDuplicates: true }))
  if (favOff.length) await must(c.from('favorite_venues').delete().eq('user_id', uid).in('venue_id', favOff))

  const info = getGoingInfo()
  const goOn = ids(o.going, true).filter(id => info[id]), goOff = ids(o.going, false)
  if (goOn.length) await must(c.from('saved_events').upsert(goOn.map(event_id => ({ user_id: uid, event_id, ...info[event_id]! })), { onConflict: 'user_id,event_id', ignoreDuplicates: true }))
  if (goOff.length) await must(c.from('saved_events').delete().eq('user_id', uid).in('event_id', goOff))

  const row: Record<string, unknown> = {}
  const sentPrefs = getPreferences()
  if (o.prefs === 'set' || (o.prefs === 'ifEmpty' && !hasPrefs(prefsOf(await readSettings(c, uid))))) {
    Object.assign(row, { pref_types: sentPrefs.types, pref_subtypes: sentPrefs.subtypes, pref_genres: sentPrefs.genres })
  }
  const sentLang = detectLanguage()
  if (o.language) row.language = sentLang
  if (o.onboarding) row.onboarding_done = true
  if (Object.keys(row).length) await must(c.from('user_settings').upsert({ user_id: uid, ...row }, { onConflict: 'user_id' }))

  assertOwner(uid)
  const next = clearSent(getOutbox(), o)
  if (JSON.stringify(getPreferences()) === JSON.stringify(sentPrefs)) delete next.prefs
  if (detectLanguage() === sentLang) delete next.language
  if (o.onboarding) delete next.onboarding
  if (next.consentsAt === o.consentsAt) delete next.consentsAt
  setOutbox(next)
}

async function pull(c: SupabaseClient, uid: string): Promise<SyncResult> {
  const [fav, saved, settings] = await Promise.all([
    must<{ venue_id: string }[]>(c.from('favorite_venues').select('venue_id').eq('user_id', uid)),
    must<({ event_id: string } & SavedInfo)[]>(c.from('saved_events').select('event_id, event_date, venue_id, title')
      .eq('user_id', uid).order('event_date', { ascending: false })),
    readSettings(c, uid),
  ])
  assertOwner(uid)
  const server = { favorites: fav.map(r => r.venue_id), saved, prefs: prefsOf(settings) }
  const m = mergeServer(server, getOutbox(), getGoingInfo())
  lsSet('favorites', JSON.stringify(m.favorites))
  lsSet('going', JSON.stringify(m.going))
  setGoingInfo(m.info)
  if (m.prefs) lsSet('preferences', JSON.stringify(m.prefs))
  notifyPreferencesChanged()

  // At most once a day (task 104: deletion of accounts inactive for 24 months)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' })
  if (lsGet(KEY.lastActive) !== today) {
    await must(c.from('user_settings').upsert({ user_id: uid, last_active_at: new Date().toISOString() }, { onConflict: 'user_id' }))
    lsSet(KEY.lastActive, today)
  }
  return { ok: true, hasTypes: getPreferences().types.length > 0, onboardingDone: Boolean(settings?.onboarding_done) }
}

const FAILED: SyncResult = { ok: false, hasTypes: false, onboardingDone: false }

async function run(full: boolean): Promise<SyncResult> {
  const c = getClient()
  const uid = getAuthUser()?.id
  if (!c || !uid || !navigator.onLine) return FAILED
  try {
    await push(c, uid)
    return full ? await pull(c, uid) : { ...FAILED, ok: true }
  } catch (e) {
    // Foreign key error = the account was deleted elsewhere. The client keeps such a login until
    // the access token ends (1 h), so end it here: SIGNED_OUT -> "Prihlásenie vypršalo" (7d.10)
    if (e instanceof SyncError && e.code === '23503') {
      const { error } = await c.auth.refreshSession()
      if (error && error.status && error.status < 500 && error.status !== 429) await c.auth.signOut({ scope: 'local' })
    }
    return FAILED
  }
}

let chain: Promise<unknown> = Promise.resolve()
/** One at a time. full = upload + download, otherwise only upload. */
export function syncNow(full = true): Promise<SyncResult> {
  const p = chain.then(() => run(full))
  chain = p.catch(() => {})
  return p
}

export function hasUnsent(): boolean { return !isOutboxEmpty(getOutbox()) }

const PULL_AGAIN_MS = 60 * 1000

/** On start, after changes (0.8 s), back online and on return to the app. */
export function installSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let last = Date.now()
  const full = () => { last = Date.now(); if (getAuthUser()) void syncNow() }
  const onChange = () => { clearTimeout(timer); timer = setTimeout(() => void syncNow(false), 800) }
  const onVisible = () => {
    if (document.visibilityState === 'visible') { if (Date.now() - last > PULL_AGAIN_MS) full() }
    else if (getAuthUser() && hasUnsent()) void syncNow(false)
  }
  full()
  window.addEventListener(LOCAL_CHANGE_EVENT, onChange)
  window.addEventListener('online', full)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    clearTimeout(timer)
    window.removeEventListener(LOCAL_CHANGE_EVENT, onChange)
    window.removeEventListener('online', full)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
