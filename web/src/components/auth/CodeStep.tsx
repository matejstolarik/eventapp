import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Dict } from '../../i18n'
import { badCodeKind, countdown, digitsOf, RESEND_MS } from '../../core/account'
import { LoginError, saveOtpLast, sendCode, verifyCode } from '../../core/auth'
import { prefersReducedMotion } from '../../core/motion'
import { ERR, ErrorLine, FONT, Spinner, StepScreen, stepSub, stepTitle } from './parts'

type Status = null | 'checking' | 'resent' | 'wrong' | 'expired' | 'offline' | 'rate' | 'generic'

/** 7d.3: one real field over six drawn boxes. */
export function CodeStep({ dict, email, sentAt, onBack, onResent, onVerified }: {
  dict: Dict; email: string; sentAt: number; onBack: () => void
  onResent: (sentAt: number) => void
  /** Finishes the login; the step stays in "checking" until it is closed */
  onVerified: (s: Session) => Promise<void>
}) {
  const t = dict.auth
  const input = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>(null)
  const [until, setUntil] = useState(sentAt + RESEND_MS)
  const [now, setNow] = useState(Date.now)
  const [focused, setFocused] = useState(false)
  const [shake, setShake] = useState(0)
  const busyRef = useRef(false)
  const alive = useRef(true)
  useLayoutEffect(() => { alive.current = true; input.current?.focus({ preventScroll: true }); return () => { alive.current = false } }, [])
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250)
    // Back from the mail app: the field gets the cursor again
    const onVisible = () => { if (document.visibilityState === 'visible') { setNow(Date.now()); input.current?.focus({ preventScroll: true }) } }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', onVisible) }
  }, [])

  async function verify(value: string) {
    if (busyRef.current) return
    busyRef.current = true
    setStatus('checking')
    try {
      const s = await verifyCode(email, value)
      await onVerified(s)
      return
    } catch (e) {
      busyRef.current = false
      if (!alive.current) return
      const kind = e instanceof LoginError ? e.kind : 'generic'
      if (kind === 'code' || kind === 'email') {
        const bad = badCodeKind(sentAt, Date.now())
        setCode('')
        setStatus(bad)
        if (bad === 'expired') setUntil(0)
        else {
          setShake(n => n + 1)
          try { navigator.vibrate?.(30) } catch { /* not supported */ }
        }
      } else if (kind === 'rate') { setCode(''); setStatus('rate'); setUntil(Date.now() + RESEND_MS) }
      else setStatus(kind)
      input.current?.focus({ preventScroll: true })
    }
  }

  function change(text: string) {
    if (busyRef.current) return
    const d = digitsOf(text)
    setCode(d)
    setStatus(null)
    if (d.length === 6) void verify(d)
  }

  async function resend() {
    if (busyRef.current || Date.now() < until) return
    busyRef.current = true
    try {
      await sendCode(email)
      const at = Date.now()
      saveOtpLast({ email, sentAt: at })
      onResent(at)
      if (!alive.current) return
      setCode('')
      setStatus('resent')
      setUntil(at + RESEND_MS)
    } catch (e) {
      if (!alive.current) return
      const kind = e instanceof LoginError ? e.kind : 'generic'
      setStatus(kind === 'offline' || kind === 'rate' ? kind : 'generic')
      if (kind === 'rate') setUntil(Date.now() + RESEND_MS)
    } finally {
      busyRef.current = false
      input.current?.focus({ preventScroll: true })
    }
  }

  const checking = status === 'checking'
  const badBoxes = status === 'wrong' || status === 'expired'
  const left = until - now
  const retry = (status === 'offline' || status === 'generic') && code.length === 6
  const errorText = status === 'wrong' ? t.codeWrong : status === 'expired' ? t.codeExpired : status === 'offline' ? t.offline
    : status === 'rate' ? t.tooMany : status === 'generic' ? t.generic : null
  const action: React.CSSProperties = { height: 44, padding: 0, border: 0, background: 'none', color: '#B9B6CC', fontFamily: FONT, fontSize: 15, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }
  return (
    <StepScreen testId="login-step-code" onBack={onBack} backLabel={t.back}>
      <h1 style={stepTitle}>{t.codeTitle}</h1>
      <p style={stepSub}>{t.codeSub[0]}<span style={{ color: '#F4F2FF', fontWeight: 600 }}>{email}</span>{t.codeSub[1]}</p>
      <div key={shake} style={{ position: 'relative', marginTop: 24, animation: shake > 0 && !prefersReducedMotion() ? 'fzShake 300ms ease-in-out' : undefined }}>
        <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} style={{
              height: 56, borderRadius: 14, boxSizing: 'border-box', background: '#23232F',
              border: `2px solid ${badBoxes ? ERR : focused && !checking && i === Math.min(code.length, 5) ? '#F4F2FF' : '#3A3A50'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 600, color: checking ? '#B9B6CC' : '#F4F2FF',
            }}>{code[i] ?? ''}</span>
          ))}
        </div>
        <input ref={input} data-testid="login-code-input" className="fz-input fz-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          aria-label={t.codeTitle} value={code} readOnly={checking}
          onChange={e => change(e.target.value)}
          onPaste={e => { e.preventDefault(); change(e.clipboardData.getData('text')) }}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 0, outline: 'none',
            background: 'transparent', color: 'transparent', caretColor: 'transparent', fontSize: 16,
          }} />
      </div>
      <div style={{ minHeight: 20, marginTop: 10, fontSize: 14, lineHeight: '20px', color: '#B9B6CC' }}>
        {checking && <span role="status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Spinner size={18} color="#B9B6CC" />{t.codeChecking}</span>}
        {status === 'resent' && <span role="status">{t.codeResent}</span>}
        {errorText && <ErrorLine text={errorText} />}
      </div>
      <div style={{ marginTop: 10, height: 44, display: 'flex', justifyContent: 'space-between' }}>
        {retry
          ? <button type="button" data-testid="login-code-retry" style={{ ...action, cursor: 'pointer' }} onClick={() => void verify(code)}>{t.retry}</button>
          : <button type="button" data-testid="login-code-resend" disabled={left > 0} style={{ ...action, cursor: left > 0 ? 'default' : 'pointer' }} onClick={() => void resend()}>
            {left > 0 ? t.resendIn(countdown(left)) : t.resend}
          </button>}
        <button type="button" style={{ ...action, cursor: 'pointer' }} onClick={onBack}>{t.changeEmail}</button>
      </div>
    </StepScreen>
  )
}
