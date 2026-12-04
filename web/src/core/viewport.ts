// Task 093: iPhone home-screen mode (viewport-fit=cover + black-translucent).
//
// Reported on an iPhone with Dynamic Island, app started from the home screen:
// the page is drawn from the very top of the display, but the fixed root
// (inset: 0) is only "display height minus the top safe area" tall, so a black
// strip of that height stays under the bottom navigation.
//
// Fix: in iOS standalone mode only, when the window is full-screen and shorter
// than the display by at most a safe-area-sized gap, set --app-gap to that gap.
// Fixed elements anchored to the bottom use fixedBottom(px) =
// calc(px - var(--app-gap, 0px)), which moves them down to the real display
// edge. Without the variable (browser, Android) the value is exactly px.
// 100dvh / 100lvh are not used: in standalone mode they come from the same
// (short) viewport, and 100lvh would hide the navigation under Safari's
// toolbar in the normal browser.

const MAX_GAP_PX = 100   // larger than any safe area: a bigger gap = split view etc.

type NavigatorStandalone = Navigator & { standalone?: boolean }

/** Missing height in px (display height - window height), or null. */
export function computeAppGap(
  standalone: boolean | undefined,
  inner: { w: number; h: number },
  scr: { w: number; h: number },
): number | null {
  if (standalone !== true) return null                 // iOS home-screen mode only
  const portrait = inner.h >= inner.w
  const fullH = portrait ? Math.max(scr.w, scr.h) : Math.min(scr.w, scr.h)
  const fullW = portrait ? Math.min(scr.w, scr.h) : Math.max(scr.w, scr.h)
  if (Math.abs(inner.w - fullW) > 1) return null       // not full width (iPad split view)
  const gap = fullH - inner.h
  if (gap <= 0 || gap > MAX_GAP_PX) return null
  return gap
}

function apply() {
  const gap = computeAppGap(
    (navigator as NavigatorStandalone).standalone,
    { w: window.innerWidth, h: window.innerHeight },
    { w: window.screen.width, h: window.screen.height },
  )
  const style = document.documentElement.style
  if (gap) style.setProperty('--app-gap', `${gap}px`)
  else style.removeProperty('--app-gap')
}

export function installViewportFix() {
  if (typeof window === 'undefined') return
  apply()
  window.addEventListener('resize', apply)
  window.addEventListener('orientationchange', () => setTimeout(apply, 300))
}

/** `bottom` for position: fixed elements: px above the real display bottom. */
export const fixedBottom = (px = 0) => `calc(${px}px - var(--app-gap, 0px))`

/** Top offset below the status bar: design spacing + safe area. */
export const safeTop = (px: number) => `calc(${px}px + env(safe-area-inset-top, 0px))`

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
