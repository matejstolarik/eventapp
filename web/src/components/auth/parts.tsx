import { createPortal } from 'react-dom'
import type { Dict } from '../../i18n'
import { pressClass, prefersReducedMotion } from '../../core/motion'
import googleG from '../../assets/google-g.png'

// Task 105, docs/design.md 7d: shared parts of the login screens.

export const HEAD = "'Bricolage Grotesque', sans-serif"
export const FONT = "'Outfit', sans-serif"
export const PINK = '#FF4D8D'
export const PINK_DARK = '#1A0710'
export const ERR = '#FF8FB0'
/** Text and e-mail button on the pink welcome screen (7d.14) */
export const INK = '#0B0A0F'
/** Above everything in the app (onboarding is 200) */
export const Z_LAYER = 210
/** 16 px above the bottom safe area */
export const BOTTOM_PAD = 'calc(16px + env(safe-area-inset-bottom))'
/** "Vrch" of 7d */
export const topPad = (px: number) => `calc(${px}px + env(safe-area-inset-top))`

export function Spinner({ size, color }: { size: number; color: string }) {
  return (
    <span aria-hidden="true" data-testid="spinner" style={{
      width: size, height: size, borderRadius: size / 2, boxSizing: 'border-box', flex: 'none', display: 'inline-block',
      border: `2.5px solid ${color}`, borderTopColor: 'transparent', animation: 'fzSpin 0.8s linear infinite',
    }} />
  )
}

export function ErrorLine({ text, color = ERR, style }: { text: string; color?: string; style?: React.CSSProperties }) {
  return (
    <div role="alert" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontFamily: FONT, fontSize: 14, lineHeight: '20px', color, textAlign: 'left', ...style }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
        <circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5h.01" />
      </svg>
      <span>{text}</span>
    </div>
  )
}

/** Main button 52 px; `tone` second = grey (#2A2838), danger = delete account (7d.7). */
export function BigButton({ label, onClick, busy = false, tone = 'main', muted = false, testId }: {
  label: string; onClick: () => void; busy?: boolean; tone?: 'main' | 'second' | 'danger'; muted?: boolean; testId?: string
}) {
  const bg = { main: PINK, second: '#2A2838', danger: '#3A1420' }[tone]
  const fg = { main: PINK_DARK, second: muted ? '#8E8AA6' : '#F4F2FF', danger: ERR }[tone]
  return (
    <button type="button" data-testid={testId} onClick={onClick} aria-busy={busy || undefined} className={pressClass()} style={{
      width: '100%', height: 52, borderRadius: 26, border: 0, flex: 'none', cursor: 'pointer',
      background: bg, color: fg,
      fontFamily: FONT, fontSize: 16, fontWeight: 700,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>{busy ? <Spinner size={22} color={fg} /> : label}</button>
  )
}

function loginBtn(extra: React.CSSProperties): React.CSSProperties {
  return {
    position: 'relative', width: '100%', height: 52, borderRadius: 26, border: 0, flex: 'none', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 48px', boxSizing: 'border-box', ...extra,
  }
}

/** Google + e-mail buttons and the small print (7d "Spoločné"), used by the welcome screen (`onPink`, 7d.14) and the panel. */
export function LoginButtons({ dict, onPink = false, noGoogle, googleBusy, error, onGoogle, onEmail, onLegal }: {
  dict: Dict; onPink?: boolean; noGoogle: boolean; googleBusy: boolean; error: string | null
  onGoogle: () => void; onEmail: () => void; onLegal: (doc: 'terms' | 'privacy') => void
}) {
  const t = dict.auth
  const link = (label: string, doc: 'terms' | 'privacy') => (
    <button type="button" onClick={() => onLegal(doc)} style={{
      display: 'inline', padding: 0, border: 0, background: 'none', font: 'inherit', color: '#B9B6CC', textDecoration: 'underline', cursor: 'pointer',
      ...(onPink ? { color: INK, fontWeight: 600 } : null),
    }}>{label}</button>
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {error && <ErrorLine text={error} color={onPink ? INK : undefined} style={{ marginBottom: 12 }} />}
      {!noGoogle && (
        // Google brand rules, dark theme, pill (sizes 1.15x); never recolour
        <button type="button" data-testid="login-google" onClick={onGoogle} aria-label={t.google} aria-busy={googleBusy || undefined} style={loginBtn({
          background: '#131314', boxShadow: 'inset 0 0 0 1px #8E918F', color: '#E3E3E3', marginBottom: 12,
          fontFamily: "'Google Sans', 'Outfit', sans-serif", fontSize: 16, lineHeight: '23px', fontWeight: 500,
        })}>
          {googleBusy ? <Spinner size={22} color="#E3E3E3" /> : (
            <>
              <img src={googleG} alt="" width={23} height={23} style={{ position: 'absolute', left: 18, top: 14.5 }} />
              {t.google}
            </>
          )}
        </button>
      )}
      <button type="button" data-testid="login-email" onClick={onEmail} className={pressClass()} style={loginBtn({
        background: onPink ? INK : noGoogle ? PINK : '#2A2838', color: onPink ? '#FFFFFF' : noGoogle ? PINK_DARK : '#F4F2FF',
        fontFamily: FONT, fontSize: 16, fontWeight: 600,
      })}>
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          aria-hidden="true" style={{ position: 'absolute', left: 18, top: 14.5 }}>
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" /><path d="M3 7l9 6 9-6" />
        </svg>
        {t.email}
      </button>
      <p style={{ margin: '16px 0 0', fontFamily: FONT, fontSize: 12, lineHeight: '17px', color: onPink ? 'rgba(11,10,15,0.72)' : '#8E8AA6', textAlign: 'center', textWrap: 'pretty' } as React.CSSProperties}>
        {t.small[0]}{link(t.smallTerms, 'terms')}{t.small[1]}{link(t.smallPrivacy, 'privacy')}{t.small[2]}
      </p>
    </div>
  )
}

/** Full-screen login step (7d.2, 7d.3); slides in like the onboarding. */
export function StepScreen({ children, onBack, backLabel, testId }: {
  children: React.ReactNode; onBack: () => void; backLabel: string; testId: string
}) {
  return createPortal(
    <div data-testid={testId} style={{ position: 'fixed', inset: 0, zIndex: Z_LAYER + 5, background: '#111118', color: '#F4F2FF', fontFamily: FONT, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, overflowY: 'auto', boxSizing: 'border-box', padding: `${topPad(12)} 20px ${BOTTOM_PAD}`,
        animation: prefersReducedMotion() ? undefined : 'fzInRight 200ms cubic-bezier(.2,.8,.2,1)',
      }}>
        <button type="button" data-testid="login-back" onClick={onBack} aria-label={backLabel} style={{
          width: 44, height: 44, marginLeft: -10, padding: 0, border: 0, background: 'none', color: '#F4F2FF', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export const stepTitle: React.CSSProperties = { margin: '8px 0 0', fontFamily: HEAD, fontSize: 28, fontWeight: 700, lineHeight: 1.15 }
export const stepSub: React.CSSProperties = { margin: '6px 0 0', fontSize: 15, lineHeight: '21px', color: '#B9B6CC', overflowWrap: 'anywhere' }
