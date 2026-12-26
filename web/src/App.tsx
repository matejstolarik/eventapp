import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import type { EventsData, Language } from './core/types'
import { detectLanguage, isOnboardingPending, setOnboardingPending, setStoredPeriod } from './core/store'
import { setLastFetched, getLastFetched, getStoredFilter, setStoredFilter } from './core/store'
import { DEFAULT_FILTER, type EventFilter } from './core/filter'
import { BottomNav } from './components/BottomNav'
import type { Tab } from './components/BottomNav'
import { OfflineBanner } from './components/OfflineBanner'
import { UpdatePrompt } from './components/UpdatePrompt'
import { EventsPage } from './pages/EventsPage'
import { MapPage } from './pages/MapPage'
import { EventPage } from './pages/EventPage'
import { VenuePage } from './pages/VenuePage'
import { PlacesPage } from './pages/PlacesPage'
import { MyAccountPage } from './pages/MyAccountPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { PreferencesPage } from './pages/PreferencesPage'
import { SettingsPage } from './pages/SettingsPage'
import { getDict } from './i18n'
import {
  LOGIN_REQUEST_EVENT, clearExpired, isLoggedIn, isWelcomeSeen, requestLogin, setWelcomeSeen, shouldShowWelcome, type LoginAction,
} from './core/account'
import { installAuth } from './core/auth'
import { restoreScroll, takeAuthReturn } from './core/authReturn'
import { installSync, setSyncData } from './core/sync'
import { setWelcomeLook } from './core/welcomeLook'
import { useAuth, useExpired } from './core/useAuth'
import { LoginFlow, type LoginDone, type LoginRequest } from './components/auth/LoginFlow'
import { Toast, type ToastData } from './components/Toast'
import { DebugViewport } from './components/DebugViewport'
import { fixedBottom, isViewportDebug, setViewportDebug, DBG_EVENT } from './core/viewport'

type Route =
  | { page: Tab }
  | { page: 'event'; eventId: string }
  | { page: 'venue'; venueId: string }
  | { page: 'preferences' }
  | { page: 'settings' }

// Debug switch for screenshots/tests: ?dbg=onboarding always shows the onboarding.
const DEBUG_ONBOARDING = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('dbg') === 'onboarding'
// Task 093: ?dbg=viewport shows a small panel with viewport / safe-area numbers.
// Task 102: it now turns on the stored diagnostics (also: 5 taps on the signature).
if (typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('dbg') === 'viewport') setViewportDebug(true)

function useViewportDebug(): boolean {
  const [on, setOn] = useState(isViewportDebug)
  useEffect(() => {
    const upd = () => setOn(isViewportDebug())
    window.addEventListener(DBG_EVENT, upd)
    return () => window.removeEventListener(DBG_EVENT, upd)
  }, [])
  return on
}

/** Task 079: Akcie is the first tab and the start page (empty hash); the map has its own hash. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\//, '')
  if (path.startsWith('akcia/')) {
    return { page: 'event', eventId: path.slice(6) }
  }
  if (path.startsWith('miesto/')) {
    return { page: 'venue', venueId: path.slice(7) }
  }
  if (path === 'miesta') return { page: 'places' }
  if (path === 'mapa') return { page: 'map' }
  if (path === 'ucet') return { page: 'account' }
  if (path === 'preferencie') return { page: 'preferences' }
  if (path === 'nastavenia') return { page: 'settings' }
  return { page: 'events' }
}

/** Tab shown for a route (overlays keep the tab underneath; preferences and settings belong to My account). */
export function tabOfRoute(r: Route): Tab {
  if (r.page === 'map' || r.page === 'places' || r.page === 'account' || r.page === 'events') return r.page
  if (r.page === 'preferences' || r.page === 'settings') return 'account'
  return 'events'
}


/** Hash of a tab, used below an open event / place when returning from Google. */
const TAB_HASH: Record<Tab, string> = { events: '#/akcie', map: '#/mapa', places: '#/miesta', account: '#/ucet' }

// Task 105: read (and clean) the address before the first render looks at the hash
const authReturn = takeAuthReturn()

/** Login shown on start: return from Google, a code being typed, or the welcome screen. */
function initialLogin(): LoginRequest | null {
  const r = authReturn
  const page = typeof window === 'undefined' ? 'events' : parseHash(window.location.hash).page
  const welcome = shouldShowWelcome({ loggedIn: isLoggedIn(), seen: isWelcomeSeen(), sharedLink: page === 'event' || page === 'venue' })
  if (r) {
    const kind = r.pending?.kind ?? (welcome ? 'welcome' : 'sheet')
    const base = { kind, action: r.pending?.action ?? null }
    if (r.type === 'google-code') return { ...base, start: { type: 'google-code', code: r.code } }
    if (r.type === 'email-code') return { ...base, start: { type: 'email-code', email: r.pending.email ?? '', sentAt: r.pending.at } }
    if (!r.cancelled) return { ...base, start: { type: 'google-error' } }
    if (r.pending) return base
  }
  return welcome ? { kind: 'welcome', action: null } : null
}

type MapPendingSelect = { venueId: string; date: string } | null

export default function App() {
  const debugViewport = useViewportDebug()
  const [data, setData] = useState<EventsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const [lastFetched, setLastFetchedState] = useState<Date | null>(null)
  const [lang, setLang] = useState<Language>(detectLanguage)
  const [activeTab, setActiveTab] = useState<Tab>(() => tabOfRoute(parseHash(window.location.hash)))
  // Task 105: login first (7d.1); the onboarding starts only after it, or continues when left midway
  const user = useAuth()
  const expired = useExpired()
  const [login, setLogin] = useState<LoginRequest | null>(initialLogin)
  const [showOnboarding, setShowOnboarding] = useState(() => isOnboardingPending() || DEBUG_ONBOARDING)
  const blocked = showOnboarding || login?.kind === 'welcome'
  // Task 108: pink while the welcome screen is coming; later LoginFlow decides
  const pinkStart = loading && login?.kind === 'welcome' && login.start?.type !== 'email-code'
  useLayoutEffect(() => { if (loading || !login) setWelcomeLook(pinkStart) }, [loading, login, pinkStart])
  const [toast, setToast] = useState<ToastData | null>(null)
  const toastId = useRef(0)
  const showToast = (t: Omit<ToastData, 'id'>) => setToast({ ...t, id: ++toastId.current })
  const [mapPendingSelect, setMapPendingSelect] = useState<MapPendingSelect>(null)
  const [mapPanelOpen, setMapPanelOpen] = useState(false)
  // Task 075: one filter for Mapa and Akcie, stored locally
  const [filter, setFilter] = useState<EventFilter>(getStoredFilter)
  useEffect(() => { setStoredFilter(filter) }, [filter])

  // Hash routing
  const [route, setRoute] = useState<Route>(() => {
    const r = parseHash(window.location.hash)
    return r
  })

  // Track which pages were ever mounted (once true, never unmount)
  const mapMountedRef = useRef(false)
  const eventsMountedRef = useRef(false)
  const accountMountedRef = useRef(false)
  const settingsMountedRef = useRef(false)
  const settingsFromAccount = useRef(false)
  if (data !== null && !blocked) mapMountedRef.current = true
  if (activeTab === 'events' && !blocked) eventsMountedRef.current = true
  if (activeTab === 'account') accountMountedRef.current = true
  if (route.page === 'settings') settingsMountedRef.current = true

  useEffect(() => {
    function onHashChange() {
      const r = parseHash(window.location.hash)
      setRoute(r)
      // Sync activeTab from hash for tab pages
      if (r.page === 'places' || r.page === 'events' || r.page === 'account' || r.page === 'map') setActiveTab(r.page)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function navigate(newRoute: Route) {
    if (newRoute.page === 'event') {
      window.location.hash = `/akcia/${(newRoute as { page: 'event'; eventId: string }).eventId}`
    } else if (newRoute.page === 'venue') {
      window.location.hash = `/miesto/${(newRoute as { page: 'venue'; venueId: string }).venueId}`
    } else if (newRoute.page === 'places') {
      window.location.hash = '/miesta'
    } else if (newRoute.page === 'events') {
      window.location.hash = '/akcie'
    } else if (newRoute.page === 'account') {
      window.location.hash = '/ucet'
    } else if (newRoute.page === 'preferences') {
      window.location.hash = '/preferencie'
    } else if (newRoute.page === 'settings') {
      window.location.hash = '/nastavenia'
    } else {
      window.location.hash = '/mapa'
    }
    setRoute(newRoute)
  }

  function openEvent(eventId: string) {
    navigate({ page: 'event', eventId })
  }

  function openVenue(venueId: string) {
    navigate({ page: 'venue', venueId })
  }

  function openVenueFromPlaces(venueId: string) {
    // Ensure places hash in history so Back returns to places list
    if (window.location.hash !== '#/miesta') {
      history.pushState(null, '', '#/miesta')
    }
    navigate({ page: 'venue', venueId })
  }

  function goBack() {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      navigate({ page: 'events' })
    }
  }

  function openPreferences() {
    navigate({ page: 'preferences' })
  }

  function openSettings() {
    settingsFromAccount.current = true
    navigate({ page: 'settings' })
  }

  /** Task 107: Settings always close to My account, also when the app was opened right on them. */
  function closeSettings() {
    if (settingsFromAccount.current) {
      settingsFromAccount.current = false
      window.history.back()
    } else {
      history.replaceState(null, '', '#/ucet')
      setRoute({ page: 'account' })
      setActiveTab('account')
    }
  }

  function goToEventsToday() {
    setStoredPeriod({ type: 'today' })
    setActiveTab('events')
    if (parseHash(window.location.hash).page !== 'events') window.location.hash = '/akcie'
  }

  // ── Login (task 105) ──
  useEffect(() => {
    const offAuth = installAuth()
    const offSync = installSync()
    const onRequest = (e: Event) => {
      setToast(null)
      setLogin(cur => cur ?? { kind: 'sheet', action: (e as CustomEvent<LoginAction | null>).detail })
    }
    window.addEventListener(LOGIN_REQUEST_EVENT, onRequest)
    return () => { offAuth(); offSync(); window.removeEventListener(LOGIN_REQUEST_EVENT, onRequest) }
  }, [])
  useEffect(() => { if (data) setSyncData(data) }, [data])
  useEffect(() => {
    if (!loading && authReturn?.pending?.scroll.length) restoreScroll(authReturn.pending.scroll)
  }, [loading])

  function onLoginClosed() {
    const welcome = login?.kind === 'welcome'
    setLogin(null)
    if (!welcome) return
    setWelcomeSeen()
    goToEventsToday()
  }
  function onLoginDone(r: LoginDone) {
    const welcome = login?.kind === 'welcome'
    setLogin(null)
    if (r.onboarding) { setOnboardingPending(); setShowOnboarding(true); return }
    if (welcome) goToEventsToday()
    showToast({ text: getDict(lang).auth.loggedInAs(r.email) })
  }
  function onLoggedOut(text: string) {
    setFilter(DEFAULT_FILTER)
    if (parseHash(window.location.hash).page === 'settings') closeSettings()
    showToast({ text })
  }

  // "Prihlásenie vypršalo" (7d.10): stays until used or until the person goes elsewhere
  useEffect(() => {
    if (!expired) return
    const t = getDict(lang).auth
    showToast({ text: t.expired, button: t.logIn, onButton: () => requestLogin(null), sticky: true })
    clearExpired()
  }, [expired]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setToast(t => t?.sticky ? null : t) }, [route, activeTab])
  // Preferences belong to an account
  useEffect(() => {
    if (!user && route.page === 'preferences') { history.replaceState(null, '', '#/ucet'); setRoute({ page: 'account' }); setActiveTab('account') }
  }, [user, route])

  function goToMap(venueId: string, date: string) {
    setActiveTab('map')
    setMapPendingSelect({ venueId, date })
    navigate({ page: 'map' })
  }

  // Callbacks for EventsPage/PlacesPage to register their scroll-to-top functions
  const eventsScrollTopRef = useRef<(() => void) | null>(null)
  const placesScrollTopRef = useRef<(() => void) | null>(null)

  function handleTabChange(tab: Tab) {
    if (tab === activeTab) {
      // Tap on active tab → scroll to top
      if (tab === 'events') eventsScrollTopRef.current?.()
      if (tab === 'places') placesScrollTopRef.current?.()
      return
    }
    setActiveTab(tab)
    if (tab === 'places') {
      window.location.hash = '/miesta'
    } else if (tab === 'events') {
      window.location.hash = '/akcie'
    } else if (tab === 'account') {
      window.location.hash = '/ucet'
    } else if (tab === 'map') {
      window.location.hash = '/mapa'
    }
  }

  async function refreshData(noStore = false) {
    const url = `${import.meta.env.BASE_URL}events.json`
    const res = await fetch(url, noStore ? { cache: 'no-store' } : {})
    const d: EventsData = await res.json()
    setData(d)
    setIsOffline(false)
    setLastFetchedState(d.generated_at ? new Date(d.generated_at) : new Date())
    setLastFetched()
  }

  // Fetch events data
  useEffect(() => {
    refreshData()
      .catch(() => {
        setIsOffline(true)
        setLastFetchedState(getLastFetched())
      })
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Network status
  useEffect(() => {
    function onOnline() { setIsOffline(false) }
    function onOffline() { setIsOffline(true) }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  if (loading) {
    return (
      <div style={{
        position: 'fixed', inset: 0, bottom: fixedBottom(), background: pinkStart ? '#FF4D8D' : '#111118',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <div style={{
          width: 40, height: 40, borderRadius: 20,
          border: `3px solid ${pinkStart ? 'rgba(11,10,15,0.2)' : '#2A2838'}`, borderTopColor: pinkStart ? '#0B0A0F' : '#FF4D8D',
          animation: 'spin 0.8s linear infinite'
        }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  // Map is active when on map tab and not on overlay page
  const isOverlay = route.page === 'event' || route.page === 'venue' || route.page === 'preferences' || route.page === 'settings'
  const isMapActive = !isOverlay && activeTab === 'map'

  return (
    <div id="app-root" style={{ position: 'fixed', inset: 0, bottom: fixedBottom(), background: '#111118', display: 'flex', flexDirection: 'column' }}>
      {debugViewport && <DebugViewport />}
      {isOffline && !isOverlay && <OfflineBanner lang={lang} lastFetched={lastFetched} />}

      {/* Page content — no overflow:hidden so nested scroll containers work on mobile */}
      <div style={{ flex: 1, position: 'relative' }}>
        {/* Map — always mounted once data loads, hidden when not active tab.
            Never unmounted so the WebGL context survives tab switches and overlay navigation. */}
        {mapMountedRef.current && (
          <div style={{ position: 'absolute', inset: 0, display: isMapActive ? undefined : 'none' }}>
            <MapPage
              data={data!}
              lang={lang}
              isVisible={isMapActive}
              onEventOpen={openEvent}
              pendingSelect={mapPendingSelect}
              onPendingSelectHandled={() => setMapPendingSelect(null)}
              onPanelOpenChange={setMapPanelOpen}
              onToast={showToast}
              filter={filter}
              onFilterChange={setFilter}
            />
          </div>
        )}
        {!mapMountedRef.current && activeTab === 'map' && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ color: '#B9B6CC' }}>Žiadne dáta</p>
          </div>
        )}
        {eventsMountedRef.current && (
          <div style={{ position: 'absolute', inset: 0, display: activeTab === 'events' && !isOverlay ? undefined : 'none' }}>
            <EventsPage
              data={data ?? { schema_version: 1, generated_at: '', venues: [], events: [] }}
              lang={lang}
              isVisible={activeTab === 'events' && !isOverlay}
              onEventOpen={openEvent}
              filter={filter}
              onFilterChange={setFilter}
              registerScrollToTop={fn => { eventsScrollTopRef.current = fn }}
              onRefresh={() => refreshData(true).catch(() => { throw new Error('refresh failed') })}
              onOpenPreferences={openPreferences}
              onToast={showToast}
            />
          </div>
        )}
        {activeTab === 'places' && !isOverlay && (
          <PlacesPage
            data={data ?? { schema_version: 1, generated_at: '', venues: [], events: [] }}
            lang={lang}
            onVenueOpen={openVenueFromPlaces}
            registerScrollToTop={fn => { placesScrollTopRef.current = fn }}
            onRefresh={() => refreshData(true).catch(() => { throw new Error('refresh failed') })}
          />
        )}
        {accountMountedRef.current && (
          <div style={{ position: 'absolute', inset: 0, display: activeTab === 'account' && !isOverlay ? undefined : 'none' }}>
            <MyAccountPage
              data={data}
              lang={lang}
              onEventOpen={openEvent}
              onOpenPreferences={openPreferences}
              onOpenSettings={openSettings}
            />
          </div>
        )}
      </div>

      <UpdatePrompt lang={lang} visible={!isOverlay && !(isMapActive && mapPanelOpen) && !toast} />

      {!isOverlay && (
        <BottomNav active={activeTab} lang={lang} onChange={handleTabChange} />
      )}

      {/* Event page renders as a full-screen overlay; MapPage stays mounted underneath */}
      {route.page === 'event' && (
        <div style={{ position: 'fixed', inset: 0, bottom: fixedBottom(), background: '#111118', zIndex: 50 }}>
          {isOffline && <OfflineBanner lang={lang} lastFetched={lastFetched} />}
          <EventPage
            key={(route as { page: 'event'; eventId: string }).eventId}
            eventId={(route as { page: 'event'; eventId: string }).eventId}
            data={data ?? { schema_version: 1, generated_at: '', venues: [], events: [] }}
            lang={lang}
            userLocation={null}
            onBack={goBack}
            onVenueOpen={openVenue}
            onGoToMap={goToMap}
          />
        </div>
      )}

      {/* Task 079: My account -> Event preferences */}
      {route.page === 'preferences' && (
        <div style={{ position: 'fixed', inset: 0, bottom: fixedBottom(), background: '#111118', zIndex: 55 }}>
          <PreferencesPage
            data={data ?? { schema_version: 1, generated_at: '', venues: [], events: [] }}
            lang={lang}
            onBack={goBack}
            onChanged={() => { if (isLoggedIn()) showToast({ text: getDict(lang).event.addedToGoing, ms: 3000 }) }}
          />
        </div>
      )}

      {/* Task 107: My account -> Settings. Stays mounted once opened, like My account:
          an export or its panel must not be lost when the person goes elsewhere. */}
      {settingsMountedRef.current && (
        <div style={{ position: 'fixed', inset: 0, bottom: fixedBottom(), background: '#111118', zIndex: 55, display: route.page === 'settings' ? undefined : 'none' }}>
          {isOffline && <OfflineBanner lang={lang} lastFetched={lastFetched} />}
          <SettingsPage
            lang={lang}
            visible={route.page === 'settings'}
            offline={isOffline}
            onLangChange={setLang}
            onBack={closeSettings}
            onLoggedOut={onLoggedOut}
            onToast={showToast}
          />
        </div>
      )}

      {/* Task 079: onboarding, above everything; task 105: only after a login */}
      {showOnboarding && data && (
        <OnboardingPage data={data} lang={lang} onClose={() => { setShowOnboarding(false); goToEventsToday() }} />
      )}

      {login && (
        <LoginFlow request={login} data={data} lang={lang} tabHash={TAB_HASH[activeTab]} onDone={onLoginDone} onClose={onLoginClosed} />
      )}
      {toast && <Toast toast={toast} onHide={() => setToast(null)} />}

      {/* Venue profile renders as overlay above everything */}
      {route.page === 'venue' && (
        <div style={{ position: 'fixed', inset: 0, bottom: fixedBottom(), background: '#111118', zIndex: 55 }}>
          {isOffline && <OfflineBanner lang={lang} lastFetched={lastFetched} />}
          <VenuePage
            venueId={(route as { page: 'venue'; venueId: string }).venueId}
            data={data ?? { schema_version: 1, generated_at: '', venues: [], events: [] }}
            lang={lang}
            userLocation={null}
            onBack={goBack}
            onEventOpen={openEvent}
            onGoToMap={goToMap}
          />
        </div>
      )}
    </div>
  )
}
