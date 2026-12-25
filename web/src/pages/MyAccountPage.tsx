import type { EventsData, Language, Event, Venue } from '../core/types'
import { getDict } from '../i18n'
import { getGoing } from '../core/store'
import { requestLogin } from '../core/account'
import { useAuth } from '../core/useAuth'
import { useForYouPrefs } from '../core/useForYouPrefs'
import { ForYouSetupCard } from '../components/ForYouSetupCard'
import { isEventFinished } from '../core/events'
import { joinDot, formatDateDMY } from '../core/dot'
import { SparkleIcon, useImageFallback } from '../components/EventRow'
import { thumbCandidates } from '../core/eventImage'
import { safeTop } from '../core/viewport'
import { pressClass } from '../core/motion'
import { IconSettings } from '../icons'

interface Props {
  data: EventsData | null
  lang: Language
  onEventOpen: (eventId: string) => void
  /** Task 079: My account → Event preferences */
  onOpenPreferences: () => void
  /** Task 107: My account → Settings */
  onOpenSettings: () => void
}

export function MyAccountPage({ data, lang, onEventOpen, onOpenPreferences, onOpenSettings }: Props) {
  const dict = getDict(lang)
  const user = useAuth()
  const hasTypes = useForYouPrefs().types.length > 0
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

  return (
    <div style={{
      position: 'absolute', inset: 0, overflowY: 'auto',
      paddingBottom: 110
    }}>
      <div style={{ padding: `${safeTop(56)} 16px 0` }}>
        {/* The button is taller than the heading: negative margins keep the heading and the e-mail where they were */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: user ? 4 : 24 }}>
          <h1 style={{ flex: 1, minWidth: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 32, fontWeight: 700 }}>
            {dict.account.title}
          </h1>
          <button type="button" data-testid="account-settings" onClick={onOpenSettings} aria-label={dict.account.settings} className={pressClass()} style={{
            width: 44, height: 44, margin: '-8px 0', padding: 0, borderRadius: 22, background: '#23232F', color: '#F4F2FF', flex: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <IconSettings size={22} />
          </button>
        </div>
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
      </div>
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
