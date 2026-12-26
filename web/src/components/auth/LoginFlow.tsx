import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { EventsData, Language } from '../../core/types'
import { getDict } from '../../i18n'
import { hideGoogle, KEY, lsJson, type LoginAction } from '../../core/account'
import { completeLogin, dropSession, finishGoogle, googleTokenLogin, googleUrl, LoginError, type OtpLast } from '../../core/auth'
import { captureScroll, clearPending, savePending, type LoginPending } from '../../core/authReturn'
import type { GoogleCredential } from '../../core/googleButton'
import { useBackTrap } from '../../core/backTrap'
import { isIosStandalone } from '../../core/viewport'
import { setWelcomeLook } from '../../core/welcomeLook'
import { FuzzerMark } from '../Brand'
import { BOTTOM_PAD, FONT, HEAD, INK, LoginButtons, PINK, topPad } from './parts'
import { ConfirmSheet, Sheet, waitSheetClosed } from './Sheet'
import { EmailStep } from './EmailStep'
import { CodeStep } from './CodeStep'
import { LegalPage, type LegalDoc } from './LegalPage'

// Task 105: the login itself, over the welcome screen (7d.1) or in the panel (7d.4).

export interface LoginRequest {
  kind: 'welcome' | 'sheet'
  action: LoginAction | null
  /** Continue after a return to the app */
  start?: { type: 'google-code'; code: string } | { type: 'google-error' } | { type: 'email-code'; email: string; sentAt: number }
}

export interface LoginDone { email: string; onboarding: boolean }

interface Props {
  request: LoginRequest
  data: EventsData | null
  lang: Language
  /** Tab under an open event / place, to restore after Google */
  tabHash: string
  onDone: (r: LoginDone) => void
  /** Closed without a login (Skip, cross, Back) */
  onClose: () => void
}

export function LoginFlow({ request, data, lang, tabHash, onDone, onClose }: Props) {
  const dict = getDict(lang)
  const t = dict.auth
  const { kind, action, start } = request
  const welcome = kind === 'welcome'
  const [step, setStep] = useState<'buttons' | 'email' | 'code'>(start?.type === 'email-code' ? 'code' : 'buttons')
  const [email, setEmail] = useState(() => start?.type === 'email-code' ? start.email : lsJson<OtpLast | null>(KEY.otpLast, null)?.email ?? '')
  const [sentAt, setSentAt] = useState(start?.type === 'email-code' ? start.sentAt : 0)
  const [googleBusy, setGoogleBusy] = useState(start?.type === 'google-code')
  const [error, setError] = useState<string | null>(start?.type === 'google-error' ? t.googleFailed : null)
  const [legal, setLegal] = useState<LegalDoc | null>(null)
  const [closing, setClosing] = useState(false)
  const [confirmSkip, setConfirmSkip] = useState(false)
  const closed = useRef(false)
  /** Raised when the person does something else than wait for Google */
  const googleRun = useRef(0)
  const finishing = useRef(false)

  const release = useBackTrap(() => {
    if (finishing.current) return true
    if (step !== 'buttons') { stepBack(); return true }
    if (welcome) { askSkip(); return true }
    void close()
    return false
  })

  // The e-mail, code and document screens over the welcome screen stay dark
  const pink = welcome && step === 'buttons' && !legal
  useLayoutEffect(() => { setWelcomeLook(pink) }, [pink])

  function pending(via: 'google' | 'code', extra: Partial<LoginPending> = {}): LoginPending {
    return { via, kind, action, hash: window.location.hash, tabHash, scroll: captureScroll(), at: Date.now(), ...extra }
  }

  async function leave(then: () => void) {
    if (closed.current) return
    closed.current = true
    clearPending()
    setClosing(true)
    await Promise.all([release(), welcome ? undefined : waitSheetClosed()])
    then()
  }
  function close() {
    googleRun.current++
    return leave(onClose)
  }

  /** 7d.14: Skip and system Back ask first. Waiting for Google ends, as with any other tap. */
  function askSkip() {
    if (finishing.current || closed.current) return
    googleRun.current++
    clearPending()
    setGoogleBusy(false)
    setConfirmSkip(true)
  }

  function stepBack() {
    clearPending()
    setStep(s => s === 'code' ? 'email' : 'buttons')
  }

  async function finish(session: Session) {
    finishing.current = true
    const r = await completeLogin(session, kind, action, data)
    await leave(() => onDone(r))
  }

  /** Another tap meanwhile (e-mail, Skip) cancels the login that is being finished. */
  function finishWith(login: Promise<Session>) {
    const run = googleRun.current
    login.then(
      async s => { if (run !== googleRun.current) await dropSession(); else await finish(s) },
      e => { if (run === googleRun.current) { setGoogleBusy(false); setError(e instanceof LoginError && e.kind === 'offline' ? t.offline : t.googleFailed) } },
    )
  }

  /** Task 114: Google's own button. The app stays open under Google's window, so the person
   *  returns to the same place; a closed window reports nothing and changes nothing. */
  function googleCredential(c: GoogleCredential) {
    if (finishing.current || closed.current || step !== 'buttons') return
    googleRun.current++
    setError(null)
    setGoogleBusy(true)
    finishWith(googleTokenLogin(c))
  }

  // Return from Google
  const started = useRef(false)
  useEffect(() => {
    if (started.current || start?.type !== 'google-code') return
    started.current = true
    finishWith(finishGoogle(start.code))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Back from Google's page without choosing: the page may come from the browser's cache
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { googleRun.current++; clearPending(); setGoogleBusy(false) } }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  async function tapGoogle() {
    if (googleBusy) return
    setError(null)
    setGoogleBusy(true)
    const run = ++googleRun.current
    try {
      const url = await googleUrl()
      if (run !== googleRun.current) return
      savePending(pending('google'))
      window.location.assign(url)
    } catch (e) {
      if (run !== googleRun.current) return
      setGoogleBusy(false)
      setError(e instanceof LoginError && e.kind === 'offline' ? t.offline : t.googleFailed)
    }
  }

  function tapEmail() {
    if (finishing.current) return
    googleRun.current++
    clearPending()
    setGoogleBusy(false)
    setError(null)
    setStep('email')
  }

  const buttons = (
    <LoginButtons dict={dict} lang={lang} onPink={welcome} noGoogle={hideGoogle({ ua: navigator.userAgent, iosStandalone: isIosStandalone() })}
      googleBusy={googleBusy} error={error} onGoogle={() => void tapGoogle()} googleRedirect={isIosStandalone()}
      onGoogleCredential={googleCredential} onGoogleTap={() => setError(navigator.onLine ? null : t.offline)} onEmail={tapEmail} onLegal={setLegal} />
  )

  return (
    <>
      {welcome ? (
        <div data-testid="welcome" style={{
          position: 'fixed', inset: 0, zIndex: 200, background: PINK, color: INK, fontFamily: FONT,
          display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: `${topPad(12)} 20px ${BOTTOM_PAD}`,
        }}>
          <div style={{ height: 44, display: 'flex', justifyContent: 'flex-end', flex: 'none' }}>
            <button type="button" data-testid="welcome-skip" onClick={askSkip} style={{
              height: 44, border: 0, background: 'none', color: 'rgba(11,10,15,0.7)', padding: '0 4px', fontFamily: FONT, fontSize: 15, fontWeight: 600, cursor: 'pointer',
            }}>{dict.onboarding.skip}</button>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, textAlign: 'center' }}>
            <FuzzerMark height={80} />
            <h1 style={{ margin: 0, fontFamily: HEAD, fontSize: 34, fontWeight: 700, lineHeight: 1.1 }}>{dict.onboarding.welcomeTitle}</h1>
          </div>
          <div style={{ flex: 'none' }}>{buttons}</div>
        </div>
      ) : (
        <Sheet label={t.sheetTitle} testId="login-sheet" closing={closing} drag padding={`10px 20px ${BOTTOM_PAD}`}
          onRequestClose={() => { if (!finishing.current) void close() }}>
          <span style={{ display: 'block', width: 40, height: 5, borderRadius: 3, background: '#3A3A50', margin: '0 auto' }} />
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, margin: '18px 0 20px' }}>
            <h2 style={{ margin: 0, flex: 1, fontFamily: HEAD, fontSize: 24, fontWeight: 700, lineHeight: '28px', textWrap: 'balance' } as React.CSSProperties}>{t.sheetTitle}</h2>
            <button type="button" data-testid="login-sheet-close" aria-label={dict.update.close} onClick={() => { if (!finishing.current) void close() }} style={{
              width: 44, height: 44, margin: '-8px -12px -8px 0', padding: 0, border: 0, background: 'none', color: '#B9B6CC', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none',
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          {buttons}
        </Sheet>
      )}
      {confirmSkip && (
        <ConfirmSheet testId="welcome-skip-confirm" title={t.skipLoginTitle} text={t.skipLoginText} top={t.backToLogin} bottom={dict.onboarding.skip} drag
          onTop={() => true} onBottom={() => void close()} onDismiss={() => setConfirmSkip(false)} />
      )}
      {step === 'email' && !closing && (
        <EmailStep dict={dict} email={email} onEmail={setEmail} onBack={stepBack} onSent={(e, at) => {
          setEmail(e); setSentAt(at); setStep('code')
          savePending(pending('code', { email: e, at }))
        }} />
      )}
      {step === 'code' && !closing && (
        <CodeStep dict={dict} email={email} sentAt={sentAt} onBack={() => { if (!finishing.current) stepBack() }}
          onResent={at => { setSentAt(at); savePending(pending('code', { email, at })) }} onVerified={finish} />
      )}
      {legal && <LegalPage doc={legal} lang={lang} onClose={() => setLegal(null)} />}
    </>
  )
}
