import { useEffect } from 'react'
import { fixedBottom } from '../core/viewport'
import { pressClass } from '../core/motion'

export interface ToastData {
  id: number
  text: string
  button?: string
  onButton?: () => void
  /** Two lines allowed, otherwise one line ending with "…" */
  wrap?: boolean
  /** Stays until used or until the person goes elsewhere (7d.10) */
  sticky?: boolean
  /** How long it stays, default 5000 */
  ms?: number
}

/** Message above the bottom bar (7d.10): the "new version" card without the cross. */
export function Toast({ toast, onHide }: { toast: ToastData; onHide: () => void }) {
  useEffect(() => {
    if (toast.sticky) return
    const id = setTimeout(onHide, toast.ms ?? 5000)
    return () => clearTimeout(id)
  }, [toast.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div role="status" data-testid="toast" style={{
      position: 'fixed', left: 16, right: 16, bottom: fixedBottom(28 + 72 + 12), zIndex: 60,
      background: '#2A2838', color: '#F4F2FF', borderRadius: 20, padding: toast.button ? '8px 8px 8px 16px' : '12px 16px',
      fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 600, lineHeight: 1.35,
      display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
    }}>
      <span style={{ flex: 1, minWidth: 0, ...(toast.wrap ? null : { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }) }}>{toast.text}</span>
      {toast.button && (
        <button data-testid="toast-button" className={pressClass()} onClick={() => { onHide(); toast.onButton?.() }} style={{
          background: '#FF4D8D', color: '#1A0710', border: 'none', borderRadius: 16, padding: '8px 14px',
          fontSize: 14, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none',
        }}>{toast.button}</button>
      )}
    </div>
  )
}
