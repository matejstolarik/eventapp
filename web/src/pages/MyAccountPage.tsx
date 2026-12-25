import { useRef, useState } from 'react'
import type { EventsData, Language, Event, Venue } from '../core/types'
import { getDict } from '../i18n'
import { getGoing, setStoredLanguage } from '../core/store'
import { getAuthUser, requestLogin } from '../core/account'
import { deleteAccount, flushBeforeLogout, logout, LoginError } from '../core/auth'
import { downloadText, prepareExport, shareableFile } from '../core/accountData'
import { useAuth } from '../core/useAuth'
import { useForYouPrefs } from '../core/useForYouPrefs'
import { ForYouSetupCard } from '../components/ForYouSetupCard'
import { ConfirmSheet } from '../components/auth/Sheet'
import { Spinner } from '../components/auth/parts'
import { LegalPage, type LegalDoc } from '../components/auth/LegalPage'
import { isEventFinished } from '../core/events'
import { joinDot, formatDateDMY } from '../core/dot'
import { SparkleIcon, useImageFallback } from '../components/EventRow'
import { thumbCandidates } from '../core/eventImage'
import { isIosStandalone, safeTop } from '../core/viewport'
import { pressClass } from '../core/motion'
import { FuzzerSignature } from '../components/Brand'

interface Props {
  data: EventsData | null
  lang: Language
  onLangChange: (lang: Language) => void
  onEventOpen: (eventId: string) => void
  /** Task 079: My account → Event preferences */
  onOpenPreferences: () => void
  /** After a logout (105) or a deleted account (106), with the text of the message */
  onLoggedOut: (text: string) => void
  onToast: (t: { text: string; wrap?: boolean }) => void
}

const sectionTitle: React.CSSProperties = { fontSize: 20, fontWeight: 700, marginBottom: 12, color: '#F4F2FF' }

function Row({ label, arrow = false, muted = false, busy = false, onClick, testId }: { label: string; arrow?: boolean; muted?: boolean; busy?: boolean; onClick: () => void; testId: string }) {
  return (
    <button data-testid={testId} onClick={onClick} aria-busy={busy || undefined} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 0', borderBottom: '1px solid #23232F',
      background: 'none', cursor: 'pointer', color: muted ? '#B9B6CC' : '#F4F2FF', fontSize: 17, lineHeight: '24px', textAlign: 'left',
    }}>
      {label}
      {busy && <Spinner size={18} color="#B9B6CC" />}
      {arrow && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8E8AA6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M9 6l6 6-6 6" /></svg>}
    </button>
  )
}

export function MyAccountPage({ data, lang, onLangChange, onEventOpen, onOpenPreferences, onLoggedOut, onToast }: Props) {
  const dict = getDict(lang)
  const user = useAuth()
  const hasTypes = useForYouPrefs().types.length > 0
  const [legal, setLegal] = useState<LegalDoc | null>(null)
  const [confirmOut, setConfirmOut] = useState(false)
  const [unsaved, setUnsaved] = useState(false)
  // Task 106: e-mail of the account in the open "Delete account?" panel
  const [deleting, setDeleting] = useState<string | null>(null)
  const deletedRef = useRef(false) // an expired login is not a deleted account
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const preparingRef = useRef(false)
  const [shareFile, setShareFile] = useState<File | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)
  const now = new Date()

  const venueMap = data ? new Map(data.venues.map(v => [v.id, v])) : new Map()
  const goingIds = getGoing()
  const goingEvents = data
    ? data.events
        .filter(e => {
          if (!goingIds.has(e.id)) return false
          const venue = venueMap.get(e.venue_id)
          return !isEventFinished(e, now, venue?.closing ?? null, venue?.character ?? [])
        })
        .sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date)
          if (!a.start_time && !b.start_time) return 0
          if (!a.start_time) return 1
          if (!b.start_time) return -1
          return a.start_time.localeCompare(b.start_time)
        })
    : []

  function handleLangChange(newLang: Language) {
    setStoredLanguage(newLang)
    onLangChange(newLang)
  }

  // 7d.8: unsent changes go to the account first; the second text only when they cannot
  function openLogout() {
    setUnsaved(false)
    setConfirmOut(true)
    void flushBeforeLogout().then(ok => setUnsaved(!ok))
  }
  async function confirmLogout(): Promise<boolean> {
    if (!unsaved && !await flushBeforeLogout()) { setUnsaved(true); return false }
    await logout()
    return true
  }

  // 7d.7: the phone's data goes only after the server confirmed
  async function confirmDelete(): Promise<boolean> {
    setDeleteError(null)
    try { await deleteAccount(); deletedRef.current = true; return true } catch (e) {
      setDeleteError(e instanceof LoginError && e.kind === 'offline' ? dict.auth.offline : dict.auth.generic)
      return false
    }
  }

  // 7d.9
  async function downloadData() {
    if (preparingRef.current) return
    if (!navigator.onLine) { onToast({ text: dict.auth.offline, wrap: true }); return }
    preparingRef.current = true
    setPreparing(true)
    try {
      const text = await prepareExport()
      if (isIosStandalone()) {
        // A plain download leaves the home-screen app stuck (WebKit 290847): system sharing instead
        const file = shareableFile(text)
        if (!file) throw new Error('sharing not available')
        setShareError(null)
        setShareFile(file)
      } else {
        downloadText(text)
        onToast({ text: dict.auth.downloaded })
      }
    } catch {
      onToast(navigator.onLine ? { text: dict.auth.generic } : { text: dict.auth.offline, wrap: true })
    } finally {
      preparingRef.current = false
      setPreparing(false)
    }
  }
  async function share(): Promise<boolean> {
    setShareError(null)
    try { await navigator.share({ files: [shareFile!] }); return true } catch (e) {
      if ((e as Error)?.name === 'AbortError') return true // closed by the person
      setShareError(dict.auth.generic)
      return false
    }
  }

  const languages: Language[] = ['cs', 'sk', 'en']
  const legalRows = (
    <>
      <Row testId="account-terms" label={dict.auth.terms} arrow onClick={() => setLegal('terms')} />
      <Row testId="account-privacy" label={dict.auth.privacy} arrow onClick={() => setLegal('privacy')} />
    </>
  )

  return (
    <div style={{
      position: 'absolute', inset: 0, overflowY: 'auto',
      paddingBottom: 110
    }}>
      <div style={{ padding: `${safeTop(56)} 16px 0` }}>
        <h1 style={{
          fontFamily: "'Bricolage Grotesque', sans-serif",
          fontSize: 32, fontWeight: 700, marginBottom: user ? 4 : 24
        }}>
          {dict.account.title}
        </h1>
        {user && <p data-testid="account-email" style={{ margin: '0 0 24px', fontSize: 15, lineHeight: '21px', color: '#B9B6CC', overflowWrap: 'anywhere' }}>{user.email}</p>}

        {/* Task 105 (7d.5): not logged in */}
        {!user && (
          <div data-testid="account-login-card" style={{
            background: '#2A2838', borderRadius: 20, padding: '14px 16px', marginBottom: 32, boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12,
          }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '19px', fontWeight: 500, textWrap: 'balance' } as React.CSSProperties}>{dict.auth.welcomeToast.replace(' ✦', '\u00a0✦')}</p>
            <button data-testid="account-login" onClick={() => requestLogin(null)} className={pressClass()} style={{
              height: 36, padding: '0 14px', borderRadius: 18, fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', background: '#FF4D8D', color: '#1A0710',
            }}>{dict.auth.logIn}</button>
          </div>
        )}

        {/* Task 105 (7d.6): the set-up card until the account has a type, then the row */}
        {user && !hasTypes && (
          <div style={{ marginBottom: 32 }}>
            <ForYouSetupCard text={dict.prefs.forYouEmpty} button={dict.prefs.forYouEmptyButton} onSetUp={onOpenPreferences} />
          </div>
        )}
        {/* Task 079: Event preferences */}
        {user && hasTypes && <button data-testid="account-preferences" onClick={onOpenPreferences} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32,
          padding: '14px 16px', borderRadius: 16, border: 0, background: '#1C1C27', color: '#F4F2FF',
          fontFamily: "'Outfit', sans-serif", fontSize: 17, fontWeight: 600, textAlign: 'left', cursor: 'pointer',
        }}>
          <SparkleIcon size={18} color="#FF4D8D" />
          <span style={{ flex: 1 }}>{dict.prefs.title}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8E8AA6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>}

        {/* Going list */}
        {user && <section style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12, color: '#F4F2FF' }}>
            {dict.account.going}
          </h2>
          {goingEvents.length === 0 ? (
            <p style={{ color: '#B9B6CC', fontSize: 15 }}>{dict.account.noGoing}</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {goingEvents.map(event => {
                const venue = venueMap.get(event.venue_id)
                return (
                  <button
                    key={event.id}
                    style={{
                      display: 'flex', gap: 12, padding: '12px 0',
                      borderBottom: '1px solid #23232F', textAlign: 'left',
                      background: 'none', cursor: 'pointer', color: '#F4F2FF',
                      alignItems: 'center'
                    }}
                    onClick={() => onEventOpen(event.id)}
                  >
                    <GoingThumb event={event} venue={venue} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                        {event.title}
                      </p>
                      <p style={{ fontSize: 13, color: '#B9B6CC' }}>
                        {joinDot([venue?.name ?? event.venue_id, formatDateDMY(event.date), event.start_time])}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>}

        {/* Language selector */}
        <section style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12, color: '#F4F2FF' }}>
            {dict.account.language}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {languages.map(l => (
              <button
                key={l}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 0', borderBottom: '1px solid #23232F',
                  background: 'none', cursor: 'pointer',
                  color: l === lang ? '#F4F2FF' : '#B9B6CC',
                  fontSize: 17, fontWeight: l === lang ? 700 : 400
                }}
                onClick={() => handleLangChange(l)}
              >
                {dict.account.languages[l]}
                {l === lang && (
                  <span style={{
                    width: 8, height: 8, borderRadius: 4, background: '#FF4D8D'
                  }} />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* 7d.5, 7d.6 (tasks 105, 106) */}
        <section>
          {user && <h2 style={sectionTitle}>{dict.auth.account}</h2>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {user && <Row testId="account-download" label={dict.auth.downloadData} busy={preparing} onClick={() => void downloadData()} />}
            {legalRows}
            {user && <Row testId="account-logout" label={dict.auth.logOut} onClick={openLogout} />}
            {user && <Row testId="account-delete" label={dict.auth.deleteAccount} muted onClick={() => { deletedRef.current = false; setDeleteError(null); setDeleting(user.email) }} />}
          </div>
        </section>

        {/* Task 095 (C2): brand signature + version, scrolls with the content */}
        <FuzzerSignature lang={lang} />
      </div>
      {legal && <LegalPage doc={legal} lang={lang} onClose={() => setLegal(null)} />}
      {confirmOut && (
        <ConfirmSheet testId="logout-confirm" title={dict.auth.logOutTitle} text={unsaved ? dict.auth.logOutUnsaved : dict.auth.logOutText}
          top={dict.auth.logOut} bottom={dict.auth.back} onTop={confirmLogout}
          onDismiss={() => { setConfirmOut(false); if (!getAuthUser()) onLoggedOut(dict.auth.loggedOut) }} />
      )}
      {deleting !== null && (
        <ConfirmSheet testId="delete-confirm" title={dict.auth.deleteTitle} text={dict.auth.deleteText(deleting)} error={deleteError}
          top={dict.auth.deleteAccount} topTone="danger" bottom={dict.auth.keepAccount} onTop={confirmDelete}
          onDismiss={() => { setDeleting(null); if (deletedRef.current) onLoggedOut(dict.auth.deleted) }} />
      )}
      {shareFile && (
        <ConfirmSheet testId="file-ready" title={dict.auth.fileReady} text={dict.auth.fileText} error={shareError}
          top={dict.auth.saveFile} bottom={dict.auth.close} onTop={share} onDismiss={() => setShareFile(null)} />
      )}
    </div>
  )
}

/** Task 082: event image -> venue image_card -> the previous empty square. */
function GoingThumb({ event, venue }: { event: Event; venue?: Venue | null }) {
  const { src, onError } = useImageFallback(thumbCandidates(event, venue))
  return src ? (
    <img key={src} src={src} alt="" width={56} height={56} decoding="async" onError={onError} style={{
      width: 56, height: 56, borderRadius: 12, objectFit: 'cover', flexShrink: 0
    }} />
  ) : (
    <div style={{
      width: 56, height: 56, borderRadius: 12,
      background: '#23232F', flexShrink: 0
    }} />
  )
}
