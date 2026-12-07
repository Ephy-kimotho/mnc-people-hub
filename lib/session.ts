/**
 * Browser-side session bookkeeping.
 *
 * The access token stays in memory, but the absolute server expiry and the
 * last user activity have to survive a reload so an idle tab cannot silently
 * refresh itself back to life. Both are stored in localStorage.
 */
const EXPIRES_KEY = "mnc.session.expires_at"
const ACTIVITY_KEY = "mnc.session.last_activity"

export const IDLE_TIMEOUT_MS = 30 * 60 * 1000
export const IDLE_WARNING_MS = 2 * 60 * 1000
export const ABSOLUTE_WARNING_MS = 5 * 60 * 1000

function readNumber(key: string): number | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(key)
  if (!raw) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

export function readSessionExpiry(): number | null {
  return readNumber(EXPIRES_KEY)
}

export function writeSessionExpiry(iso: string | null | undefined) {
  if (typeof window === "undefined") return
  if (!iso) {
    window.localStorage.removeItem(EXPIRES_KEY)
    return
  }
  const value = new Date(iso).getTime()
  if (Number.isFinite(value)) {
    window.localStorage.setItem(EXPIRES_KEY, String(value))
  }
}

export function readLastActivity(): number | null {
  return readNumber(ACTIVITY_KEY)
}

export function writeLastActivity(at = Date.now()) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(ACTIVITY_KEY, String(at))
}

export function clearSessionStorage() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(EXPIRES_KEY)
  window.localStorage.removeItem(ACTIVITY_KEY)
}

export function idleDeadline(lastActivity: number) {
  return lastActivity + IDLE_TIMEOUT_MS
}
