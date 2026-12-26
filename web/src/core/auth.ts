// Task 105: login (Google, code from an e-mail), logout, end of login.
import type { Session, SupabaseClient, User } from '@supabase/supabase-js'
import type { EventsData } from './types'
import {
  AUTH_EVENT, KEY, claimDevice, errorKind, getAuthUser, lsDel, lsGet, lsSet, setAuthUser, setWelcomeSeen,
  shouldStartOnboarding, wipeUserData, type ErrorKind, type LoginAction,
} from './account'
import type { GoogleCredential } from './googleButton'
import { getClient } from './supabase'
import { hasUnsent, syncNow } from './sync'
import { getStoredEventsFilters, notifyPreferencesChanged, setFavorite, setGoing, setStoredEventsFilters } from './store'

export class LoginError extends Error { constructor(readonly kind: ErrorKind) { super(kind) } }

type AnyError = { status?: number; code?: string } | null | undefined
const fail = (e: AnyError) => new LoginError(errorKind(e, navigator.onLine))

let leaving = false

/** Watches for the end of the login. Call once on start. */
export function installAuth(): () => void {
  const c = getClient()
  if (!c) return () => {}
  if (getAuthUser() && lsGet(KEY.session) === null) setAuthUser(null, { expired: true })
  const { data } = c.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' && !leaving && getAuthUser()) {
      setAuthUser(null, { expired: true }) // the phone's data stays (7d.10)
      notifyPreferencesChanged()
    }
    const u = getAuthUser(), s = session?.user
    if (u && s && s.id === u.id && s.email && s.email !== u.email) setAuthUser({ id: u.id, email: s.email })
  })
  return () => data.subscription.unsubscribe()
}

/** Only the e-mail is kept (docs/legal/privacy): removes the name and photo Google sent along. */
async function keepOnlyEmail(c: SupabaseClient, user: User): Promise<void> {
  const drop = Object.fromEntries(Object.keys(user.user_metadata ?? {})
    .filter(k => /name|picture|avatar/.test(k)).map(k => [k, null]))
  if (Object.keys(drop).length) await c.auth.updateUser({ data: drop }).catch(() => {})
}

/** Login with the ID token from Google's own button (task 114). */
export async function googleTokenLogin({ token, nonce }: GoogleCredential): Promise<Session> {
  const c = getClient()
  if (!navigator.onLine) throw new LoginError('offline')
  if (!c) throw new LoginError('generic')
  const { data, error } = await c.auth.signInWithIdToken({ provider: 'google', token, nonce })
  if (error || !data.session) throw fail(error)
  await keepOnlyEmail(c, data.user)
  return data.session
}

/** Address of Google's page, for places where Google's button does not work (task 114:
 *  iPhone home-screen app, Google's script not loaded). The caller saves the pending state and leaves the app. */
export async function googleUrl(): Promise<string> {
  const c = getClient()
  if (!navigator.onLine) throw new LoginError('offline')
  if (!c) throw new LoginError('generic')
  const { data, error } = await c.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error || !data.url) throw fail(error)
  return data.url
}

let exchange: Promise<Session> | null = null
/** The code from the address works once (StrictMode calls twice). */
export function finishGoogle(code: string): Promise<Session> {
  exchange ??= (async () => {
    const c = getClient()
    if (!c) throw new LoginError('generic')
    const { data, error } = await c.auth.exchangeCodeForSession(code)
    if (error || !data.session) throw fail(error)
    await keepOnlyEmail(c, data.user)
    return data.session
  })()
  return exchange
}

export async function sendCode(email: string): Promise<void> {
  const c = getClient()
  if (!navigator.onLine) throw new LoginError('offline')
  if (!c) throw new LoginError('generic')
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
  if (error) throw fail(error)
}

export async function verifyCode(email: string, token: string): Promise<Session> {
  const c = getClient()
  if (!navigator.onLine) throw new LoginError('offline')
  if (!c) throw new LoginError('generic')
  const { data, error } = await c.auth.verifyOtp({ email, token, type: 'email' })
  if (error || !data.session) throw fail(error)
  return data.session
}

/** A login the person cancelled while it was finishing. */
export async function dropSession(): Promise<void> {
  await getClient()?.auth.signOut({ scope: 'local' }).catch(() => {})
}

export const FOR_YOU_ON_EVENT = 'eventapp:for-you-on'
const SYNC_WAIT_MS = 12000

/** After a successful login (7d.12): whose data is on the phone -> what the person
 *  wanted -> upload and merge -> only then whether to show the onboarding. */
export async function completeLogin(
  session: Session, origin: 'welcome' | 'sheet', action: LoginAction | null, data: EventsData | null,
): Promise<{ email: string; onboarding: boolean }> {
  const user = { id: session.user.id, email: session.user.email ?? '' }
  claimDevice(user.id)
  setWelcomeSeen()
  setAuthUser(user)
  notifyPreferencesChanged()
  if (action?.kind === 'favorite') setFavorite(action.venueId, true)
  if (action?.kind === 'going') {
    const e = data?.events.find(x => x.id === action.eventId)
    if (e) setGoing(e, true)
    window.dispatchEvent(new Event(AUTH_EVENT)) // the event page re-reads the bookmark
  }
  if (action?.kind === 'forYou') {
    setStoredEventsFilters({ ...getStoredEventsFilters(), forYou: true })
    window.dispatchEvent(new Event(FOR_YOU_ON_EVENT))
  }
  const failed = { ok: false, hasTypes: false, onboardingDone: false }
  const r = await Promise.race([syncNow(), new Promise<typeof failed>(res => setTimeout(() => res(failed), SYNC_WAIT_MS))])
  return { email: user.email, onboarding: shouldStartOnboarding(origin, r) }
}

/** Sends unsent changes; false when some are left. */
export async function flushBeforeLogout(): Promise<boolean> {
  if (hasUnsent()) await syncNow(false)
  return !hasUnsent()
}

/** Deletes the account on the server (7d.7, supabase/functions/delete-account), then the
 *  phone's data as on logout. Throws LoginError; the phone's data is kept then. */
export async function deleteAccount(): Promise<void> {
  const c = getClient()
  if (!navigator.onLine) throw new LoginError('offline')
  if (!c) throw new LoginError('generic')
  leaving = true // a sync running meanwhile may notice the deleted account: not an expired login
  try {
    const { data, error } = await c.functions.invoke('delete-account', { method: 'POST' })
    if (error || data?.deleted !== true) throw new LoginError(navigator.onLine ? 'generic' : 'offline')
    await logout()
  } catch (e) {
    if (getAuthUser() && lsGet(KEY.session) === null) setAuthUser(null, { expired: true })
    throw e
  } finally { leaving = false }
}

export async function logout(): Promise<void> {
  leaving = true
  try {
    // Local sign-out: removes the session even offline, other phones stay logged in
    await getClient()?.auth.signOut({ scope: 'local' }).catch(() => {})
    lsDel(KEY.session)
    wipeUserData()
    lsDel(KEY.otpLast)
    lsDel('filter')
    setStoredEventsFilters({ ...getStoredEventsFilters(), forYou: false })
    setAuthUser(null)
    notifyPreferencesChanged()
  } finally { leaving = false }
}

export interface OtpLast { email: string; sentAt: number }
export function saveOtpLast(o: OtpLast): void { lsSet(KEY.otpLast, JSON.stringify(o)) }
