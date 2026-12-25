// Task 105: what to continue with when the app starts – return from Google (?code= /
// ?error=) or a code from an e-mail being typed when the system closed the app (7d.3, 7d.4).
import { KEY, CODE_VALID_MS, lsDel, lsGet, lsJson, lsSet, type LoginAction } from './account'

export interface LoginPending {
  via: 'google' | 'code'
  /** Where the login was opened: welcome screen or the panel */
  kind: 'welcome' | 'sheet'
  action: LoginAction | null
  /** Screen under the login, the tab below it and scroll positions */
  hash: string
  tabHash: string
  scroll: [string, number][]
  at: number
  email?: string
}

export type AuthReturn =
  | { type: 'google-code'; code: string; pending: LoginPending | null }
  | { type: 'google-error'; cancelled: boolean; pending: LoginPending | null }
  | { type: 'email-code'; pending: LoginPending }
  | null

const GOOGLE_VALID_MS = 15 * 60 * 1000

export function parseAuthReturn(loc: { search: string; hash: string }, pending: LoginPending | null, now: number): AuthReturn {
  const q = new URLSearchParams(loc.search)
  const h = new URLSearchParams(loc.hash.startsWith('#/') ? '' : loc.hash.replace(/^#/, ''))
  const google = pending?.via === 'google' && now - pending.at < GOOGLE_VALID_MS ? pending : null
  const code = q.get('code')
  if (code) return { type: 'google-code', code, pending: google }
  const error = q.get('error') ?? h.get('error')
  if (error) {
    const errorCode = q.get('error_code') ?? h.get('error_code')
    // The person closed Google's account choice: nothing is shown (7d.10)
    const cancelled = error === 'access_denied' && (!errorCode || errorCode === 'access_denied')
    return { type: 'google-error', cancelled, pending: google }
  }
  if (pending?.via === 'code' && now - pending.at < CODE_VALID_MS) {
    // A shared link opened meanwhile wins; the code is offered at the next normal start
    const plain = loc.hash === '' || loc.hash === '#/' || loc.hash === pending.hash
    if (plain) return { type: 'email-code', pending }
  }
  return null
}

export function savePending(p: LoginPending): void { lsSet(KEY.loginPending, JSON.stringify(p)) }
export function clearPending(): void { lsDel(KEY.loginPending) }

let result: AuthReturn | undefined

/** Reads the address once, before the app looks at it, cleans it and restores the screen. */
export function takeAuthReturn(): AuthReturn {
  if (result !== undefined) return result
  if (typeof window === 'undefined') return (result = null)
  const pending = lsJson<LoginPending | null>(KEY.loginPending, null)
  result = parseAuthReturn(window.location, pending, Date.now())
  if (lsGet(KEY.user)) { if (result?.type === 'email-code') result = null }
  if (!result) {
    if (pending?.via === 'google') clearPending()
    return result
  }
  if (result.type !== 'email-code') clearPending()
  const p = result.pending
  const q = new URLSearchParams(window.location.search)
  for (const k of ['code', 'error', 'error_code', 'error_description', 'sb_flow_id']) q.delete(k)
  const base = window.location.pathname + (q.size ? `?${q}` : '')
  history.replaceState(null, '', base + (p?.tabHash ?? ''))
  // Event / place / preferences lie above a tab: Back must lead to the tab, not to Google
  if (p && p.hash !== p.tabHash) history.pushState(null, '', base + p.hash)
  return result
}

// ── Scroll position ────────────────────────────────────────────────────────

/** Scrolled elements of the visible screen, by their path in the page. */
export function captureScroll(): [string, number][] {
  const root = document.getElementById('app-root')
  const out: [string, number][] = []
  root?.querySelectorAll<HTMLElement>('*').forEach(el => {
    if (el.scrollTop <= 0) return
    const path: number[] = []
    for (let e: Element = el; e !== root && e.parentElement; e = e.parentElement) path.unshift([...e.parentElement.children].indexOf(e))
    out.push([path.join('.'), Math.round(el.scrollTop)])
  })
  return out
}

/** Restores them once the lists are long enough again (gives up after ~3 s). */
export function restoreScroll(saved: [string, number][]): void {
  const until = Date.now() + 3000
  const left = new Map(saved)
  const step = () => {
    const root = document.getElementById('app-root')
    for (const [path, top] of left) {
      let el: Element | null | undefined = root
      for (const i of path.split('.')) el = el?.children[Number(i)]
      if (!el) continue
      el.scrollTop = top
      if (Math.abs(el.scrollTop - top) < 2) left.delete(path)
    }
    if (left.size && Date.now() < until) setTimeout(step, 100)
  }
  if (left.size) step()
}
