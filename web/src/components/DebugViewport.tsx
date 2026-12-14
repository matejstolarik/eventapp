// Task 093: viewport numbers for diagnosing the iPhone home-screen layout.
// Task 102: opened by 5 taps on the signature in My account (stored in
// localStorage). Task 103: variant buttons removed, the panel stays for future
// checks. Debug only; not part of the app design.
import { useEffect, useState } from 'react'
import { safeAreaInsets, DBG_EVENT, STANDALONE_CLASS } from '../core/viewport'

const r1 = (n: number) => String(Math.round(n * 10) / 10)

function rect(el: Element | null): string {
  if (!el) return '–'
  const r = el.getBoundingClientRect()
  return `top ${r1(r.top)} h ${r1(r.height)} btm ${r1(r.bottom)}`
}

/** Height in px of a CSS length (100vh, 100dvh, ...) via a probe element; '–' if unsupported. */
function cssHeight(value: string): string {
  if (!CSS.supports('height', value)) return '–'
  const el = document.createElement('div')
  el.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:1px;height:${value}`
  document.body.appendChild(el)
  const h = el.getBoundingClientRect().height
  el.remove()
  return r1(h)
}

function collect(): [string, string][] {
  const ins = safeAreaInsets()
  const nav = navigator as Navigator & { standalone?: boolean }
  const vv = window.visualViewport
  return [
    ['ios-standalone', String(document.documentElement.classList.contains(STANDALONE_CLASS))],
    ['version', __BUILD_DATE__],
    ['inner w×h', `${window.innerWidth} × ${window.innerHeight}`],
    ['screen w×h', `${screen.width} × ${screen.height}`],
    ['visualVP h / offTop', vv ? `${r1(vv.height)} / ${r1(vv.offsetTop)}` : '–'],
    ['docEl clientH', String(document.documentElement.clientHeight)],
    ['html', rect(document.documentElement)],
    ['body', rect(document.body)],
    ['#root', rect(document.getElementById('root'))],
    ['#app-root', rect(document.getElementById('app-root'))],
    ['nav', rect(document.querySelector('nav'))],
    ['safe top/btm', `${ins.top} / ${ins.bottom}`],
    ['vh/dvh/lvh/svh', ['100vh', '100dvh', '100lvh', '100svh'].map(cssHeight).join(' / ')],
    ['standalone', `${String(nav.standalone)} / dm:${matchMedia('(display-mode: standalone)').matches}`],
    ['dpr', String(window.devicePixelRatio)],
    ['UA', navigator.userAgent],
  ]
}

export function DebugViewport() {
  const [rows, setRows] = useState(collect)
  useEffect(() => {
    const upd = () => requestAnimationFrame(() => setRows(collect()))
    window.addEventListener('resize', upd)
    window.addEventListener(DBG_EVENT, upd)
    const t = setInterval(upd, 1000)
    return () => {
      window.removeEventListener('resize', upd)
      window.removeEventListener(DBG_EVENT, upd)
      clearInterval(t)
    }
  }, [])
  return (
    <div data-testid="dbg-viewport" style={{
      position: 'fixed', left: 8, right: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 9999,
      background: 'rgba(0,0,0,0.75)', color: '#0f0', font: '11px/1.35 monospace',
      padding: 8, borderRadius: 8, pointerEvents: 'none', wordBreak: 'break-all',
      userSelect: 'text',
    }}>
      {rows.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}
    </div>
  )
}
