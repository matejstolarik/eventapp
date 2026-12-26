// Task 114: Google's own button (Google Identity Services). Google shows our address in
// its window and hands the app an ID token; Supabase checks it (signInWithIdToken).

/** Public ID of the client "Fuzzer web" – the same one as in Supabase, so accounts stay the same. */
const CLIENT_ID = '350165783162-fql89jg0o1tv6qmonllhjtnjh7imks31.apps.googleusercontent.com'
const SCRIPT = 'https://accounts.google.com/gsi/client'
const LOAD_MS = 6000

/** Google draws the button 40 px high; brand rules allow scaling with the ratio kept (7d: 1.15). */
export const GOOGLE_SCALE = 1.15
export const GOOGLE_HEIGHT = 40 * GOOGLE_SCALE
/** Width asked from Google for a place `px` wide (Google's limit is 400). */
export const googleWidth = (px: number) => Math.min(400, Math.floor(px / GOOGLE_SCALE))

export interface GoogleCredential { token: string; nonce: string }

interface GsiId {
  initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; nonce: string; ux_mode: 'popup'; auto_select: boolean }): void
  renderButton(el: HTMLElement, o: Record<string, unknown>): void
}
const gsi = () => (window as { google?: { accounts?: { id?: GsiId } } }).google?.accounts?.id

let loading: Promise<GsiId> | null = null

/** Loads Google's script once; a failed load (offline, blocked) may be tried again. */
function loadGsi(): Promise<GsiId> {
  loading ??= new Promise<GsiId>((resolve, reject) => {
    const s = document.createElement('script')
    const fail = () => { clearTimeout(timer); s.remove(); loading = null; reject(new Error('gsi')) }
    const timer = setTimeout(fail, LOAD_MS)
    s.src = SCRIPT
    s.async = true
    s.onerror = fail
    s.onload = () => { clearTimeout(timer); const id = gsi(); if (id) resolve(id); else fail() }
    document.head.append(s)
  })
  return loading
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Draws the button into `el`. Google gets the hash of the nonce, Supabase the nonce itself.
 *  Returns false when the caller cancelled meanwhile; throws when Google is not available. */
export async function drawGoogleButton(el: HTMLElement, o: {
  lang: string; width: number; cancelled: () => boolean; onCredential: (c: GoogleCredential) => void; onClick: () => void
}): Promise<boolean> {
  const id = await loadGsi()
  const nonce = crypto.randomUUID() + crypto.randomUUID()
  const hashed = await sha256Hex(nonce)
  if (o.cancelled()) return false
  id.initialize({
    client_id: CLIENT_ID, nonce: hashed, ux_mode: 'popup', auto_select: false,
    callback: r => { if (r.credential && !o.cancelled()) o.onCredential({ token: r.credential, nonce }) },
  })
  el.replaceChildren()
  id.renderButton(el, {
    type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left',
    width: googleWidth(o.width), locale: o.lang, click_listener: o.onClick,
  })
  return true
}
