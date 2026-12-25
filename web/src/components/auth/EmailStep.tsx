import { useLayoutEffect, useRef, useState } from 'react'
import type { Dict } from '../../i18n'
import { canReuseCode, isEmailShape, KEY, lsJson, type ErrorKind } from '../../core/account'
import { LoginError, saveOtpLast, sendCode, type OtpLast } from '../../core/auth'
import { BigButton, ERR, ErrorLine, FONT, StepScreen, stepSub, stepTitle } from './parts'

/** 7d.2 */
export function EmailStep({ dict, email, onEmail, onBack, onSent }: {
  dict: Dict; email: string; onEmail: (v: string) => void; onBack: () => void
  onSent: (email: string, sentAt: number) => void
}) {
  const t = dict.auth
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ErrorKind | 'empty' | null>(null)
  const alive = useRef(true)
  // In the tap handler's render, so that iPhone opens the keyboard
  useLayoutEffect(() => { alive.current = true; input.current?.focus({ preventScroll: true }); return () => { alive.current = false } }, [])

  async function submit() {
    if (busy) return
    const v = email.trim()
    if (v !== email) onEmail(v)
    if (!v) { setError('empty'); input.current?.focus(); return }
    if (!isEmailShape(v)) { setError('email'); input.current?.focus(); return }
    const last = lsJson<OtpLast | null>(KEY.otpLast, null)
    if (canReuseCode(last, v, Date.now())) { onSent(v, last!.sentAt); return }
    setError(null)
    setBusy(true)
    try {
      await sendCode(v)
      const sentAt = Date.now()
      saveOtpLast({ email: v, sentAt })
      if (alive.current) onSent(v, sentAt)
    } catch (e) {
      if (alive.current) setError(e instanceof LoginError ? e.kind : 'generic')
    } finally {
      if (alive.current) setBusy(false)
    }
  }

  const fieldError = error === 'empty' || error === 'email'
  const text = error === 'empty' ? t.emailEmpty : error === 'email' ? t.emailBad : error === 'offline' ? t.offline
    : error === 'rate' ? t.tooMany : error ? t.generic : null
  return (
    <StepScreen testId="login-step-email" onBack={onBack} backLabel={t.back}>
      <h1 style={stepTitle}>{t.emailTitle}</h1>
      <p style={stepSub}>{t.emailSub}</p>
      <form noValidate onSubmit={e => { e.preventDefault(); void submit() }}>
        <input ref={input} data-testid="login-email-input" className="fz-input" type="email" inputMode="email" autoComplete="email" autoCapitalize="off"
          autoCorrect="off" spellCheck={false} enterKeyHint="go" placeholder={t.emailField} aria-label={t.emailField} aria-invalid={fieldError || undefined}
          value={email} readOnly={busy} onChange={e => { onEmail(e.target.value); setError(null) }}
          style={{
            display: 'block', width: '100%', height: 52, marginTop: 24, borderRadius: 26, boxSizing: 'border-box', padding: '0 18px', outline: 'none',
            background: '#F4F2FF', border: `2px solid ${fieldError ? ERR : '#F4F2FF'}`, color: '#111118', fontFamily: FONT, fontSize: 16,
          }} />
        {text && <ErrorLine text={text} style={{ marginTop: 10 }} />}
        <div style={{ marginTop: 16 }}><BigButton testId="login-email-submit" label={t.continue} busy={busy} onClick={() => void submit()} /></div>
      </form>
    </StepScreen>
  )
}
