// Task 106 (docs/design.md 7d.9): "Download my data". Built on the phone from the
// person's own rows (RLS allows only those), no server function.
import type { SupabaseClient } from '@supabase/supabase-js'
import { getAuthUser } from './account'
import { getClient } from './supabase'
import { syncNow } from './sync'

export const EXPORT_NAME = 'fuzzer-data'

export interface ExportRows {
  user: { email?: string; created_at: string }
  favorites: { venue_id: string; created_at: string }[]
  saved: { event_id: string; status: string; event_date: string; venue_id: string; title: string; created_at: string }[]
  settings: { language: string | null; pref_types: string[]; pref_subtypes: string[]; pref_genres: string[]; notify_enabled: boolean; onboarding_done: boolean; last_active_at: string | null } | null
  consents: { kind: string; version: string; accepted_at: string }[]
  devices: { platform: string; user_agent: string | null; created_at: string; last_ok_at: string | null }[]
  sent: { kind: string; event_id: string | null; sent_at: string }[]
}

/** The delivery address and keys work like a password, so the file only says they exist. */
const DEVICES_NOTE = 'For each device we also store its notification delivery address and encryption keys. They are left out because anyone who has them could misuse them.'

/** Contents of the file, in the order of 7d.9. */
export function buildExport(r: ExportRows, now: Date = new Date()) {
  return {
    exported_at: now.toISOString(),
    email: r.user.email ?? null,
    account_created_at: r.user.created_at,
    favorite_venues: r.favorites,
    saved_events: r.saved,
    preferences: {
      types: r.settings?.pref_types ?? [],
      subtypes: r.settings?.pref_subtypes ?? [],
      genres: r.settings?.pref_genres ?? [],
    },
    language: r.settings?.language ?? null,
    last_active_at: r.settings?.last_active_at ?? null,
    onboarding_done: r.settings?.onboarding_done ?? null,
    notifications_enabled: r.settings?.notify_enabled ?? null,
    consents: r.consents,
    notification_devices: r.devices,
    notification_devices_note: DEVICES_NOTE,
    notifications_sent: r.sent,
  }
}

async function rows<T>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await q
  if (error) throw new Error('export failed')
  return data as T
}

async function readAccount(c: SupabaseClient, uid: string): Promise<ExportRows> {
  const { data, error } = await c.auth.getUser()
  if (error || data.user?.id !== uid) throw new Error('export failed')
  const [favorites, saved, settings, consents, devices, sent] = await Promise.all([
    rows<ExportRows['favorites']>(c.from('favorite_venues').select('venue_id, created_at').eq('user_id', uid).order('created_at')),
    rows<ExportRows['saved']>(c.from('saved_events').select('event_id, status, event_date, venue_id, title, created_at').eq('user_id', uid).order('event_date')),
    rows<ExportRows['settings']>(c.from('user_settings').select('language, pref_types, pref_subtypes, pref_genres, notify_enabled, onboarding_done, last_active_at').eq('user_id', uid).maybeSingle()),
    rows<ExportRows['consents']>(c.from('consents').select('kind, version, accepted_at').eq('user_id', uid).order('accepted_at')),
    rows<ExportRows['devices']>(c.from('push_subscriptions').select('platform, user_agent, created_at, last_ok_at').eq('user_id', uid).order('created_at')),
    rows<ExportRows['sent']>(c.from('notifications_sent').select('kind, event_id, sent_at').eq('user_id', uid).order('sent_at')),
  ])
  return { user: { email: data.user.email, created_at: data.user.created_at }, favorites, saved, settings, consents, devices, sent }
}

/** Text of the file; changes waiting on the phone go to the account first. */
export async function prepareExport(): Promise<string> {
  const c = getClient(), uid = getAuthUser()?.id
  if (!c || !uid) throw new Error('export failed')
  await syncNow(false)
  return JSON.stringify(buildExport(await readAccount(c, uid)), null, 2) + '\n'
}

type ShareCheck = Pick<Navigator, 'canShare'>

/** File for the system sharing: .json, or the same text as .txt when .json is refused; null = neither. */
export function shareableFile(text: string, nav: Partial<ShareCheck> = navigator): File | null {
  for (const [ext, type] of [['json', 'application/json'], ['txt', 'text/plain']] as const) {
    const file = new File([text], `${EXPORT_NAME}.${ext}`, { type })
    try { if (nav.canShare?.({ files: [file] })) return file } catch { /* try the next type */ }
  }
  return null
}

export function downloadText(text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${EXPORT_NAME}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
