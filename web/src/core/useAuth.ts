import { useSyncExternalStore } from 'react'
import { AUTH_EVENT, getAuthUser, isExpired, type AuthUser } from './account'

function subscribe(cb: () => void): () => void {
  window.addEventListener(AUTH_EVENT, cb)
  return () => window.removeEventListener(AUTH_EVENT, cb)
}
/** Logged-in user or null; updates on login, logout and expiry (task 105). */
export function useAuth(): AuthUser | null { return useSyncExternalStore(subscribe, getAuthUser, () => null) }
export function useExpired(): boolean { return useSyncExternalStore(subscribe, isExpired, () => false) }
