// Task 103: iPhone home-screen mode (viewport-fit=cover + black-translucent).
//
// Measured on an iPhone 15 (task 102): when html is 100vh tall, WebKit in
// home-screen mode grows the window to the whole display (innerHeight 793 ->
// 852) and the bottom navigation sits at the real display edge. So, only when
// navigator.standalone === true, <html> gets the class `ios-standalone` and
// html, body, #root and #app-root are 100vh tall (global.css). In Safari
// (not standalone) and on Android nothing changes: 100% as before (100vh
// would hide the navigation under Safari's toolbar).
// Replaces the --app-gap fix from task 093.

export const STANDALONE_CLASS = 'ios-standalone'
export const DBG_KEY = 'dbg-viewport'
export const DBG_EVENT = 'dbg-viewport-change'

type NavigatorStandalone = Navigator & { standalone?: boolean }

export function isIosStandalone(): boolean {
  return typeof navigator !== 'undefined' && (navigator as NavigatorStandalone).standalone === true
}

function lsGet(k: string): string | null {
  try { return localStorage.getItem(k) } catch { return null }
}
function lsSet(k: string, v: string | null) {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* ignore */ }
}

// Task 102: hidden viewport diagnostics (5 taps on the signature in My account),
// kept for future checks.
export function isViewportDebug(): boolean { return lsGet(DBG_KEY) === '1' }

export function setViewportDebug(on: boolean) {
  lsSet(DBG_KEY, on ? '1' : null)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DBG_EVENT))
}

/** Counts quick taps; returns true on every `n`-th tap in a row (gap <= maxGapMs). */
export function createTapCounter(n = 5, maxGapMs = 1500) {
  let count = 0
  let last = -Infinity
  return (now: number): boolean => {
    count = now - last <= maxGapMs ? count + 1 : 1
    last = now
    if (count >= n) { count = 0; return true }
    return false
  }
}

const signatureTaps = createTapCounter()
/** Tap handler for the signature in My account: 5 taps toggle diagnostics. */
export function onSignatureTap(now = Date.now()) {
  if (signatureTaps(now)) setViewportDebug(!isViewportDebug())
}

export function installViewportFix() {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle(STANDALONE_CLASS, isIosStandalone())
}

/** `bottom` for position: fixed elements: px above the display bottom. */
export const fixedBottom = (px = 0) => `${px}px`

/** Top offset below the status bar: design spacing + only the part of the
 *  top safe area that exceeds a normal 40px status bar (task 103). */
export const safeTop = (px: number) => `calc(${px}px + max(0px, env(safe-area-inset-top, 0px) - 40px))`

/** Computed safe-area insets in CSS px (via a probe element). */
export function safeAreaInsets(): { top: number; right: number; bottom: number; left: number } {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;'
    + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) '
    + 'env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
  document.body.appendChild(el)
  const cs = getComputedStyle(el)
  const r = {
    top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0,
  }
  el.remove()
  return r
}
