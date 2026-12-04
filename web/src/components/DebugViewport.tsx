// Task 093: ?dbg=viewport shows viewport numbers for diagnosing iPhone
// home-screen layout. Debug only; not part of the app design.
import { useEffect, useState } from 'react'
import { safeAreaInsets } from '../core/viewport'

function collect(): [string, string][] {
  const root = document.getElementById('app-root') ?? document.getElementById('root')
  const r = root?.getBoundingClientRect()
  const ins = safeAreaInsets()
  const nav = navigator as Navigator & { standalone?: boolean }
  const vv = window.visualViewport
  return [
    ['inner w×h', `${window.innerWidth} × ${window.innerHeight}`],
    ['screen w×h', `${screen.width} × ${screen.height}`],
    ['visualViewport h', vv ? String(Math.round(vv.height * 100) / 100) : '–'],
    ['docEl clientH', String(document.documentElement.clientHeight)],
    ['root rect', r ? `top ${r.top} h ${r.height} bottom ${r.bottom}` : '–'],
    ['safe top/btm', `${ins.top} / ${ins.bottom}`],
    ['safe left/right', `${ins.left} / ${ins.right}`],
    ['--app-gap', document.documentElement.style.getPropertyValue('--app-gap') || '(none)'],
    ['standalone', `${String(nav.standalone)} / dm:${matchMedia('(display-mode: standalone)').matches}`],
    ['dpr', String(window.devicePixelRatio)],
    ['UA', navigator.userAgent],
  ]
}

export function DebugViewport() {
  const [rows, setRows] = useState(collect)
  useEffect(() => {
    const upd = () => setRows(collect())
    window.addEventListener('resize', upd)
    const t = setInterval(upd, 1000)
    return () => { window.removeEventListener('resize', upd); clearInterval(t) }
  }, [])
  return (
    <div data-testid="dbg-viewport" style={{
      position: 'fixed', left: 8, right: 8, top: '40%', zIndex: 9999,
      background: 'rgba(0,0,0,0.85)', color: '#0f0', font: '11px/1.35 monospace',
      padding: 8, borderRadius: 8, pointerEvents: 'none', wordBreak: 'break-all',
      userSelect: 'text',
    }}>
      {rows.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}
    </div>
  )
}
