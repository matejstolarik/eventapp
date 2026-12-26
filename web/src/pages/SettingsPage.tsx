import { Children, Fragment, useEffect, useRef, useState } from 'react'
import type { Language } from '../core/types'
import { getDict } from '../i18n'
import { setStoredLanguage } from '../core/store'
import { getAuthUser } from '../core/account'
import { deleteAccount, flushBeforeLogout, logout, LoginError } from '../core/auth'
import { downloadText, prepareExport, shareableFile } from '../core/accountData'
import { useAuth } from '../core/useAuth'
import { ConfirmSheet } from '../components/auth/Sheet'
import { FONT, HEAD, Spinner, topPad } from '../components/auth/parts'
import { LegalPage, type LegalDoc } from '../components/auth/LegalPage'
import { isIosStandalone } from '../core/viewport'
import { pressClass } from '../core/motion'
import { FuzzerSignature } from '../components/Brand'
import { IconCheck, IconDownload, IconFileText, IconLogOut, IconShield, IconTrash } from '../icons'

// My account → Settings (docs/design.md 7d.13, task 107): language, account, legal texts,
// logout, account deletion and the signature.

interface Props {
  lang: Language
  /** The page stays mounted while hidden, so a running export can still finish */
  visible: boolean
  /** The offline strip is shown over the top of the page */
  offline: boolean
  onLangChange: (lang: Language) => void
  onBack: () => void
  /** After a logout (105) or a deleted account (106), with the text of the message */
  onLoggedOut: (text: string) => void
  onToast: (t: { text: string; wrap?: boolean }) => void
}

// Czech first: the app is made for Prague (7d.15)
const LANGUAGES: Language[] = ['cs', 'sk', 'en']
const PAD = 16
const ICON = 20
const ICON_GAP = 12

/** Card with rows; the divider starts at the text, not under the icon. */
function Group({ title, top, icons = true, children }: { title?: string; top: number; icons?: boolean; children: React.ReactNode }) {
  const rows = Children.toArray(children)
  return (
    <section aria-label={title} style={{ marginTop: top }}>
      {title && <h2 style={{
        margin: '0 0 8px', fontFamily: FONT, fontSize: 13, fontWeight: 600, lineHeight: '17px',
        color: '#8E8AA6', textTransform: 'uppercase', letterSpacing: '0.04em',
      }}>{title}</h2>}
      <div style={{ background: '#1C1C27', borderRadius: 20, overflow: 'hidden' }}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 && <div aria-hidden="true" style={{ height: 1, background: '#2A2838', marginLeft: icons ? PAD + ICON + ICON_GAP : PAD }} />}
            {row}
          </Fragment>
        ))}
      </div>
    </section>
  )
}

function Row({ label, icon, right, muted = false, busy, pressed, onClick, testId }: {
  label: string; icon?: React.ReactNode; right?: React.ReactNode; muted?: boolean; busy?: boolean; pressed?: boolean; onClick: () => void; testId: string
}) {
  return (
    // No inline background: the pressed state comes from .m-press-row
    <button type="button" data-testid={testId} onClick={onClick} aria-busy={busy || undefined} aria-pressed={pressed} className={pressClass('m-press-row')} style={{
      width: '100%', minHeight: 52, boxSizing: 'border-box', padding: `14px ${PAD}px`, display: 'flex', alignItems: 'center', gap: ICON_GAP,
      color: muted ? '#B9B6CC' : '#F4F2FF', fontFamily: FONT, fontSize: 16, fontWeight: 500, lineHeight: '24px', textAlign: 'left',
    }}>
      {icon && <span style={{ flex: 'none', display: 'flex', color: '#B9B6CC' }}>{icon}</span>}
      <span style={{ flex: 1, minWidth: 0 }}>{label}</span>
      {right && <span style={{ flex: 'none', display: 'flex' }}>{right}</span>}
    </button>
  )
}

const arrow = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8E8AA6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
)

export function SettingsPage({ lang, visible, offline, onLangChange, onBack, onLoggedOut, onToast }: Props) {
  const dict = getDict(lang)
  const user = useAuth()
  const scroller = useRef<HTMLDivElement>(null)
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

  // Opens at the top every time, like the other subpages
  useEffect(() => { if (visible) scroller.current?.scrollTo(0, 0) }, [visible])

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

  return (
    <div ref={scroller} data-testid="settings-page" style={{
      position: 'absolute', inset: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', boxSizing: 'border-box',
      fontFamily: FONT, color: '#F4F2FF', padding: `${topPad(offline ? 44 : 12)} 16px calc(40px + env(safe-area-inset-bottom))`,
    }}>
      <button type="button" data-testid="settings-back" onClick={onBack} aria-label={dict.auth.back} style={{
        width: 44, height: 44, marginLeft: -10, padding: 0, color: '#F4F2FF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      <h1 style={{ margin: '8px 0 0', fontFamily: HEAD, fontSize: 32, fontWeight: 700, lineHeight: 1.15 }}>{dict.account.settings}</h1>

      <Group title={dict.account.language} top={24} icons={false}>
        {LANGUAGES.map(l => (
          <Row key={l} testId={`settings-lang-${l}`} label={dict.account.languages[l]} pressed={l === lang}
            right={l === lang && <IconCheck size={18} color="#FF4D8D" />} onClick={() => handleLangChange(l)} />
        ))}
      </Group>
      {user && (
        <Group title={dict.auth.account} top={28}>
          <Row testId="account-download" label={dict.auth.downloadData} icon={<IconDownload size={ICON} />} busy={preparing}
            right={preparing && <Spinner size={18} color="#B9B6CC" />} onClick={() => void downloadData()} />
        </Group>
      )}
      <Group title={dict.account.about} top={28}>
        <Row testId="account-terms" label={dict.auth.terms} icon={<IconFileText size={ICON} />} right={arrow} onClick={() => setLegal('terms')} />
        <Row testId="account-privacy" label={dict.auth.privacy} icon={<IconShield size={ICON} />} right={arrow} onClick={() => setLegal('privacy')} />
      </Group>
      {user && (
        <Group top={28}>
          <Row testId="account-logout" label={dict.auth.logOut} icon={<IconLogOut size={ICON} />} onClick={openLogout} />
        </Group>
      )}
      {user && (
        <Group top={12}>
          <Row testId="account-delete" label={dict.auth.deleteAccount} icon={<IconTrash size={ICON} />} muted
            onClick={() => { deletedRef.current = false; setDeleteError(null); setDeleting(user.email) }} />
        </Group>
      )}

      {/* Task 095 (C2): brand signature + version, scrolls with the content */}
      <FuzzerSignature lang={lang} />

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
