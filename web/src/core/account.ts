// Task 105 (docs/design.md 7d.12): who is logged in, whose data is on the phone,
// and the outbox of changes not yet saved to the account. Pure localStorage, no network.

export interface AuthUser { id: string; email: string }
/** Copy of a saved event (saved_events.event_date / venue_id / title, task 104). */
export interface SavedInfo { event_date: string; venue_id: string; title: string }

export interface PrefRow { types: string[]; subtypes: string[]; genres: string[] }

export interface Outbox {
  /** venue_id -> true add / false remove */
  fav: Record<string, boolean>
  /** event_id -> true add / false remove (details in `goingInfo`) */
  going: Record<string, boolean>
  /** 'set' = changed while logged in; 'ifEmpty' = from before login, used only when the account has none */
  prefs?: 'set' | 'ifEmpty'
  language?: boolean
  onboarding?: boolean
  /** Time of the login whose consents are not stored yet */
  consentsAt?: string
  /** Saved events from before login, waiting for events.json (date, venue, title) */
  anonGoing?: string[]
}

export const KEY = {
  user: 'authUser',
  owner: 'accountId',
  outbox: 'syncOutbox',
  goingInfo: 'goingInfo',
  welcomeSeen: 'welcomeSeen',
  loginPending: 'loginPending',
  otpLast: 'otpLast',
  lastActive: 'lastActiveDay',
  session: 'fuzzer-auth',
} as const

export function lsGet(k: string): string | null {
  try { return localStorage.getItem(k) } catch { return null }
}
export function lsSet(k: string, v: string): void {
  try { localStorage.setItem(k, v) } catch { /* ignore */ }
}
export function lsDel(k: string): void {
  try { localStorage.removeItem(k) } catch { /* ignore */ }
}
export function lsJson<T>(k: string, fallback: T): T {
  const raw = lsGet(k)
  if (!raw) return fallback
  try { return (JSON.parse(raw) as T) ?? fallback } catch { return fallback }
}

// ── Logged-in user ─────────────────────────────────────────────────────────

export const AUTH_EVENT = 'eventapp:auth'
export const LOCAL_CHANGE_EVENT = 'eventapp:local-change'

function fire(name: string): void {
  try { window.dispatchEvent(new Event(name)) } catch { /* no window */ }
}

let cachedRaw: string | null | undefined
let cachedUser: AuthUser | null = null

/** Same object until it changes (safe for useSyncExternalStore). */
export function getAuthUser(): AuthUser | null {
  const raw = lsGet(KEY.user)
  if (raw !== cachedRaw) {
    cachedRaw = raw
    const u = lsJson<AuthUser | null>(KEY.user, null)
    cachedUser = u && typeof u.id === 'string' ? u : null
  }
  return cachedUser
}
export function isLoggedIn(): boolean { return getAuthUser() !== null }

let expired = false
/** The login ended by itself (not by Log out). */
export function isExpired(): boolean { return expired }

export function setAuthUser(user: AuthUser | null, opts: { expired?: boolean } = {}): void {
  if (user) lsSet(KEY.user, JSON.stringify(user)); else lsDel(KEY.user)
  expired = !user && Boolean(opts.expired)
  fire(AUTH_EVENT)
}
export function clearExpired(): void {
  if (!expired) return
  expired = false
  fire(AUTH_EVENT)
}

// ── Outbox ─────────────────────────────────────────────────────────────────

export function getOutbox(): Outbox {
  const o = lsJson<Partial<Outbox>>(KEY.outbox, {})
  return { ...o, fav: o.fav ?? {}, going: o.going ?? {} }
}
export function setOutbox(o: Outbox): void { lsSet(KEY.outbox, JSON.stringify(o)) }

export function isOutboxEmpty(o: Outbox): boolean {
  return Object.keys(o.fav).length === 0 && Object.keys(o.going).length === 0
    && !o.prefs && !o.language && !o.onboarding && !o.consentsAt && !(o.anonGoing?.length)
}

/** Records a change made by a logged-in user and asks the sync to send it. */
export function queueChange(change: (o: Outbox) => void): void {
  if (!isLoggedIn()) return
  const o = getOutbox()
  change(o)
  setOutbox(o)
  fire(LOCAL_CHANGE_EVENT)
}

/** Outbox after a successful send: entries changed meanwhile stay. */
export function clearSent(now: Outbox, sent: Pick<Outbox, 'fav' | 'going'>): Outbox {
  const keep = (cur: Record<string, boolean>, done: Record<string, boolean>) =>
    Object.fromEntries(Object.entries(cur).filter(([k, v]) => done[k] !== v))
  return { ...now, fav: keep(now.fav, sent.fav), going: keep(now.going, sent.going) }
}

export function getGoingInfo(): Record<string, SavedInfo> { return lsJson(KEY.goingInfo, {}) }
export function setGoingInfo(i: Record<string, SavedInfo>): void { lsSet(KEY.goingInfo, JSON.stringify(i)) }

// ── Ownership of the data on the phone ─────────────────────────────────────

/** Deleted on logout and before another account logs in. Stays: language,
 *  welcomeSeen, onboardingDone (7d.8). */
const USER_DATA_KEYS = [
  'favorites', 'going', 'preferences', 'onboardingPending',
  KEY.goingInfo, KEY.outbox, KEY.owner, KEY.lastActive, KEY.loginPending,
]

export function wipeUserData(): void { for (const k of USER_DATA_KEYS) lsDel(k) }

function rawIds(key: string): string[] {
  const v = lsJson<unknown>(key, [])
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/**
 * The phone's data now belongs to `userId` (7d.12):
 *  same account   -> unsent changes stay in the outbox;
 *  other account  -> the previous account's data is deleted, nothing is uploaded;
 *  no account yet -> favourites, saved events and preferences go to the outbox.
 */
export function claimDevice(userId: string, now: Date = new Date()): 'same' | 'other' | 'anonymous' {
  const owner = lsGet(KEY.owner)
  const kind = owner === userId ? 'same' : owner ? 'other' : 'anonymous'
  if (kind === 'other') wipeUserData()
  const o = getOutbox()
  if (kind === 'anonymous') {
    for (const id of rawIds('favorites')) o.fav[id] = true
    const going = rawIds('going')
    if (going.length) o.anonGoing = going
    const p = lsJson<Partial<PrefRow>>('preferences', {})
    if (p.types?.length || p.subtypes?.length || p.genres?.length) o.prefs = 'ifEmpty'
  }
  o.language = true // the phone's language wins
  o.consentsAt = now.toISOString()
  setOutbox(o)
  lsSet(KEY.owner, userId)
  lsDel('onboardingPending')
  return kind
}

/** Moves saved events from before login to the outbox, with the copies the
 *  account needs. Past events and events no longer in events.json are not uploaded. */
export function resolveAnonGoing(
  o: Outbox, info: Record<string, SavedInfo>, find: (id: string) => SavedInfo | null,
): { outbox: Outbox; info: Record<string, SavedInfo> } {
  if (!o.anonGoing?.length) return { outbox: o, info }
  const going = { ...o.going }
  const newInfo = { ...info }
  for (const id of o.anonGoing) {
    const i = find(id)
    if (!i || id in going) continue
    going[id] = true
    newInfo[id] = i
  }
  const { anonGoing: _done, ...rest } = o
  return { outbox: { ...rest, going }, info: newInfo }
}

export interface ServerState {
  favorites: string[]
  saved: ({ event_id: string } & SavedInfo)[]
  prefs: PrefRow | null
}

export function hasPrefs(p: PrefRow | null): boolean {
  return Boolean(p && (p.types.length || p.subtypes.length || p.genres.length))
}

/** State of the phone after a download: the account + changes not sent yet. */
export function mergeServer(server: ServerState, o: Outbox, info: Record<string, SavedInfo>): {
  favorites: string[]; going: string[]; info: Record<string, SavedInfo>; prefs: PrefRow | null
} {
  const overlay = (base: string[], ch: Record<string, boolean>) => {
    const s = new Set(base)
    for (const [k, on] of Object.entries(ch)) { if (on) s.add(k); else s.delete(k) }
    return [...s]
  }
  const going = overlay(server.saved.map(r => r.event_id), o.going)
  const merged: Record<string, SavedInfo> = {}
  const rows = new Map(server.saved.map(r => [r.event_id, r]))
  for (const id of going) {
    const r = rows.get(id)
    const i = r ? { event_date: r.event_date, venue_id: r.venue_id, title: r.title } : info[id]
    if (i) merged[id] = i
  }
  return {
    favorites: overlay(server.favorites, o.fav),
    going: [...new Set([...going, ...(o.anonGoing ?? [])])],
    info: merged,
    prefs: o.prefs ? null : server.prefs, // null = keep the phone's
  }
}

// ── Welcome screen and onboarding ──────────────────────────────────────────

/** 7d.1: once, to everyone not logged in; a shared link to an event or place skips it this time. */
export function shouldShowWelcome(s: { loggedIn: boolean; seen: boolean; sharedLink: boolean }): boolean {
  return !s.loggedIn && !s.seen && !s.sharedLink
}
export function isWelcomeSeen(): boolean { return lsGet(KEY.welcomeSeen) !== null }
export function setWelcomeSeen(): void { lsSet(KEY.welcomeSeen, '1') }

export interface SyncResult { ok: boolean; hasTypes: boolean; onboardingDone: boolean }

/** 7d.11: only after login from the welcome screen, only for an account without
 *  types that has not finished or skipped it; unknown state (sync failed) = no. */
export function shouldStartOnboarding(origin: 'welcome' | 'sheet', r: SyncResult): boolean {
  return origin === 'welcome' && r.ok && !r.hasTypes && !r.onboardingDone
}

// ── Login without Google ───────────────────────────────────────────────────

/** 7d "Variant bez Google": switch for the iPhone home-screen app. Turn on only
 *  if the test on a real iPhone shows that Google does not return to the app. */
export const HIDE_GOOGLE_ON_IOS_HOME_SCREEN = false

/** Browsers built into other apps, where Google blocks the login (7d.12). */
export function isInAppBrowser(ua: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|MessengerLite|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Pinterest\/|\bLine\//i.test(ua)
}
export function hideGoogle(e: { ua: string; iosStandalone: boolean }, iosSwitch = HIDE_GOOGLE_ON_IOS_HOME_SCREEN): boolean {
  return isInAppBrowser(e.ua) || (iosSwitch && e.iosStandalone)
}

// ── E-mail and code ────────────────────────────────────────────────────────

export const CODE_VALID_MS = 60 * 60 * 1000
export const RESEND_MS = 60 * 1000

/** Supabase answers the same for a wrong and an expired code; the send time decides (7d.3). */
export function badCodeKind(sentAt: number, now: number): 'wrong' | 'expired' {
  return now - sentAt >= CODE_VALID_MS ? 'expired' : 'wrong'
}
/** Code from typed or pasted text: a standalone 6-digit group, else the first six digits. */
export function digitsOf(text: string): string {
  return /(?<!\d)\d{6}(?!\d)/.exec(text)?.[0] ?? text.replace(/\D/g, '').slice(0, 6)
}
export function isEmailShape(s: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s)
}
/** Same address within 60 s: no new code, the running countdown is shown. */
export function canReuseCode(last: { email: string; sentAt: number } | null, email: string, now: number): boolean {
  return Boolean(last && last.email.toLowerCase() === email.toLowerCase() && now - last.sentAt < RESEND_MS)
}
export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export type ErrorKind = 'offline' | 'rate' | 'code' | 'email' | 'generic'
export function errorKind(err: { status?: number; code?: string } | null | undefined, online: boolean): ErrorKind {
  if (!online) return 'offline'
  if (err?.status === 429) return 'rate'
  if (err?.code === 'otp_expired') return 'code'
  if (err?.code === 'email_address_invalid' || err?.code === 'validation_failed') return 'email'
  return 'generic'
}

// ── Asking for a login ─────────────────────────────────────────────────────

/** What the person tapped; done after the login (always switched on, 7d.4). */
export type LoginAction =
  | { kind: 'favorite'; venueId: string }
  | { kind: 'going'; eventId: string }
  | { kind: 'forYou' }

export const LOGIN_REQUEST_EVENT = 'eventapp:login-request'

/** True when logged in; otherwise opens the "Log in" panel and returns false. */
export function requireLogin(action: LoginAction): boolean {
  if (isLoggedIn()) return true
  requestLogin(action)
  return false
}
export function requestLogin(action: LoginAction | null): void {
  window.dispatchEvent(new CustomEvent(LOGIN_REQUEST_EVENT, { detail: action }))
}
