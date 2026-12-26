import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { prefersReducedMotion } from '../../core/motion'
import { useBackTrap } from '../../core/backTrap'
import { BigButton, BOTTOM_PAD, ErrorLine, FONT, HEAD, Z_LAYER } from './parts'

const ANIM_MS = 220

/** Panel from the bottom in the style of the Filter, height by content (7d.4). */
export function Sheet({ label, testId, closing, drag = false, padding, onRequestClose, children }: {
  label: string; testId: string; closing: boolean; drag?: boolean; padding: string
  onRequestClose: () => void; children: React.ReactNode
}) {
  const [reduced] = useState(prefersReducedMotion)
  const [shown, setShown] = useState(reduced)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<number | null>(null)
  useEffect(() => {
    if (reduced) return
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
    return () => cancelAnimationFrame(id)
  }, [reduced])
  const open = shown && !closing
  const end = () => {
    if (start.current === null) return
    start.current = null
    setDragging(false)
    if (dragY > 90) onRequestClose(); else setDragY(0)
  }
  return createPortal(
    <>
      <div data-testid={`${testId}-backdrop`} onClick={onRequestClose} style={{
        position: 'fixed', inset: 0, zIndex: Z_LAYER, background: 'rgba(8,8,12,0.6)',
        opacity: open ? 1 : 0, transition: reduced ? 'none' : `opacity ${ANIM_MS}ms`,
      }} />
      <section role="dialog" aria-modal="true" aria-label={label} data-testid={testId}
        onTouchStart={drag ? e => { start.current = e.touches[0]!.clientY } : undefined}
        onTouchMove={drag ? e => {
          if (start.current === null) return
          const dy = e.touches[0]!.clientY - start.current
          if (dy > 8) setDragging(true)
          setDragY(Math.max(0, dy))
        } : undefined}
        onTouchEnd={drag ? end : undefined} onTouchCancel={drag ? end : undefined}
        style={{
          position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: Z_LAYER + 1, boxSizing: 'border-box',
          background: '#1C1C27', borderRadius: '28px 28px 0 0', borderTop: '1px solid #2E2D3C',
          padding, fontFamily: FONT, color: '#F4F2FF', touchAction: drag ? 'none' : undefined,
          transform: open ? `translate3d(0, ${dragY}px, 0)` : 'translate3d(0, 100%, 0)',
          transition: reduced || dragging ? 'none' : `transform ${ANIM_MS}ms cubic-bezier(.2,.8,.2,1)`,
        }}>
        {children}
      </section>
    </>,
    document.body,
  )
}

export const waitSheetClosed = () => new Promise<void>(r => setTimeout(r, prefersReducedMotion() ? 0 : ANIM_MS))

/** Confirmation panel (7d "Spoločné: potvrdzovací panel"). `onTop` may be async; while it
 *  runs the panel cannot be closed. Returning false keeps it open. */
export function ConfirmSheet({ title, text, top, bottom, error, topTone = 'main', drag, testId, onTop, onBottom, onDismiss }: {
  title: string; text: string; top: string; bottom: string; error?: string | null; topTone?: 'main' | 'danger'; drag?: boolean; testId: string
  onTop: () => Promise<boolean> | boolean
  /** Lower button; when missing it only closes */
  onBottom?: () => void
  onDismiss: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const done = useRef(false)
  const release = useBackTrap(() => {
    if (busy) return true
    void close(onDismiss)
    return false
  })
  async function close(then: () => void) {
    if (done.current) return
    done.current = true
    setClosing(true)
    await Promise.all([release(), waitSheetClosed()])
    then()
  }
  async function tapTop() {
    if (busy || done.current) return
    setBusy(true)
    const ok = await onTop()
    setBusy(false)
    if (ok) await close(onDismiss)
  }
  const later = (fn: () => void) => { if (!busy) void close(fn) }
  return (
    <Sheet label={title} testId={testId} closing={closing} drag={drag} onRequestClose={() => later(onDismiss)} padding={`24px 20px ${BOTTOM_PAD}`}>
      <h2 style={{ margin: 0, fontFamily: HEAD, fontSize: 24, fontWeight: 700, lineHeight: '28px' }}>{title}</h2>
      <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: '21px', color: '#B9B6CC', overflowWrap: 'anywhere' }}>{text}</p>
      {error && <ErrorLine text={error} style={{ marginTop: 12 }} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
        <BigButton testId={`${testId}-top`} label={top} tone={topTone} busy={busy} onClick={() => void tapTop()} />
        <BigButton testId={`${testId}-bottom`} label={bottom} tone="second" muted={busy} onClick={() => later(onBottom ?? onDismiss)} />
      </div>
    </Sheet>
  )
}
