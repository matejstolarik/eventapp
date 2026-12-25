// Task 105: Supabase client. Only the public (publishable) key, given at build time
// (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY); access is limited by RLS (task 104).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { KEY } from './account'

const TIMEOUT_MS = 15000

/** fetch that gives up, so a silent server ends as an error and not an endless spinner. */
const timedFetch: typeof fetch = async (input, init) => {
  const ctrl = new AbortController()
  const id = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  init?.signal?.addEventListener('abort', () => ctrl.abort())
  try { return await fetch(input, { ...init, signal: ctrl.signal }) } finally { clearTimeout(id) }
}

let client: SupabaseClient | null | undefined

/** null when the build has no Supabase settings (e.g. local dev): browsing works, login does not. */
export function getClient(): SupabaseClient | null {
  if (client === undefined) {
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    client = url && key
      ? createClient(url, key, {
        // PKCE: Google returns with ?code=, which does not clash with the #/ addresses (7d.12).
        // The address is read in core/authReturn.ts.
        auth: { flowType: 'pkce', detectSessionInUrl: false, storageKey: KEY.session },
        global: { fetch: timedFetch },
      })
      : null
  }
  return client
}
