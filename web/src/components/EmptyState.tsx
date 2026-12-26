import { pressClass } from '../core/motion'
import { SparkleText } from './SparkleText'

/** Empty state without a card: a sentence and one button in the middle (Akcie; task 108:
 *  My account when logged out, 7d.15 – with an icon, a pink button and its own spacing). */
export function EmptyState({ icon, text, button, onButton, tone = 'light', buttonTestId }: {
  icon?: React.ReactNode; text: string; button: string; onButton: () => void; tone?: 'light' | 'pink'; buttonTestId?: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {icon && <div style={{ marginBottom: 16 }}>{icon}</div>}
      <p style={{
        margin: 0, fontSize: 16, color: '#B9B6CC', textAlign: 'center',
        ...(icon ? { lineHeight: '22px', maxWidth: 280, textWrap: 'balance' } : null),
      } as React.CSSProperties}><SparkleText text={text} /></p>
      <button type="button" data-testid={buttonTestId} className={pressClass()} onClick={onButton} style={{
        height: 44, padding: '0 20px', borderRadius: 22, border: 0, marginTop: icon ? 20 : 16,
        background: tone === 'pink' ? '#FF4D8D' : '#F4F2FF', color: tone === 'pink' ? '#1A0710' : '#111118',
        fontSize: 15, fontWeight: tone === 'pink' ? 700 : 600, cursor: 'pointer', fontFamily: "'Outfit', sans-serif",
      }}>{button}</button>
    </div>
  )
}
