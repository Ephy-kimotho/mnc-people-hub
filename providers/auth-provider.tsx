"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react"
import { usePathname, useRouter } from "next/navigation"
import { SessionTimeoutDialog } from "@/components/auth/session-timeout-dialog"
import { WorkspaceLoader } from "@/components/workspace-loader"
import * as authApi from "@/lib/api/auth"
import {
  clearAccessToken,
  getAccessToken,
  subscribeAccessToken,
} from "@/lib/auth-token"
import { onUnauthorized, refreshAccessToken } from "@/lib/axios"
import {
  ABSOLUTE_WARNING_MS,
  IDLE_WARNING_MS,
  clearSessionStorage,
  idleDeadline,
  readLastActivity,
  readSessionExpiry,
  writeLastActivity,
  writeSessionExpiry,
} from "@/lib/session"
import { allNavItems } from "@/components/dashboard/nav-items"
import type { LoginValues } from "@/lib/schemas/auth"
import type { AuthUser } from "@/lib/types"

type AuthStatus = "loading" | "authenticated" | "unauthenticated"

interface AuthContextValue {
  user: AuthUser | null
  accessToken: string | null
  status: AuthStatus
  isLoggedIn: boolean
  login: (values: LoginValues) => Promise<AuthUser>
  logout: () => Promise<void>
  /** Re-fetches `/auth/me` and updates `user` (e.g. after a password change). */
  refreshUser: () => Promise<AuthUser>
}

/** Screens that are reachable without a session. */
const PUBLIC_ROUTES = ["/login", "/forgot-password", "/reset-password"]

export function isPublicRoute(pathname: string) {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
}

/** Screen shown while an account still has a temporary password. */
export const CHANGE_PASSWORD_ROUTE = "/change-password"

/** Where a signed-in user lands by default. */
export const HOME_ROUTE = "/overview"

/**
 * Every path the app actually serves. Anything else is a 404, and a 404 has to
 * render its own screen rather than being bounced to `/login` — keep this in
 * sync when a route is added under `app/(auth)` or `app/(dashboard)`.
 */
const APP_ROUTES = [
  "/",
  ...PUBLIC_ROUTES,
  CHANGE_PASSWORD_ROUTE,
  "/profile",
  // Every nav page, so new routes are protected automatically
  ...allNavItems.map((item) => item.href),
]

/** Whether the path matches a real route (so a signed-out visitor belongs at login). */
export function isAppRoute(pathname: string) {
  return APP_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
}

/** Where a signed-in user should land, unless they must first set a new password. */
export function getLandingPath(user: Pick<AuthUser, "must_change_password">) {
  return user.must_change_password ? CHANGE_PASSWORD_ROUTE : HOME_ROUTE
}

/**
 * The page the visitor should be sent to, or null if they can stay. Signed-out
 * visitors go to login (never from a 404), signed-in ones leave the public
 * screens, and a temporary password pins the user to the change-password page.
 */
function getRedirect(
  status: AuthStatus,
  user: AuthUser | null,
  pathname: string
) {
  if (status === "loading") return null

  if (!user) {
    const isProtected = isAppRoute(pathname) && !isPublicRoute(pathname)
    return isProtected ? "/login" : null
  }

  const landing = getLandingPath(user)
  const onChangePassword = pathname === CHANGE_PASSWORD_ROUTE
  if (pathname === "/" || isPublicRoute(pathname)) return landing
  if (user.must_change_password !== onChangePassword) return landing
  return null
}

export const AuthContext = createContext<AuthContextValue | null>(null)

const getServerToken = () => null

export function AuthProvider({ children }: PropsWithChildren) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>("loading")
  const [warning, setWarning] = useState<"idle" | "absolute" | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [checkNonce, setCheckNonce] = useState(0)
  const bootstrapped = useRef(false)
  const lastActivityWrite = useRef(0)
  const expiring = useRef(false)

  // Mirrors the module-level token, so consumers re-render when the axios
  // interceptor refreshes it behind the scenes.
  const accessToken = useSyncExternalStore(
    subscribeAccessToken,
    getAccessToken,
    getServerToken
  )

  const startSession = useCallback(
    (profile: AuthUser, preserveActivity = false) => {
      setUser(profile)
      setStatus("authenticated")
      setWarning(null)
      setSecondsLeft(0)
      expiring.current = false
      writeSessionExpiry(profile.session_expires_at)
      if (!preserveActivity) writeLastActivity()
    },
    []
  )

  const endSession = useCallback(() => {
    clearAccessToken()
    clearSessionStorage()
    setUser(null)
    setStatus("unauthenticated")
    setWarning(null)
    setSecondsLeft(0)
  }, [])

  const forceLogout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Network failure should not keep a dead session alive
    } finally {
      endSession()
      router.replace("/login")
    }
  }, [endSession, router])

  // On load: refuse to revive a session whose absolute or idle deadline has
  // already passed, then trade the refresh cookie for an access token.
  useEffect(() => {
    if (bootstrapped.current) return
    bootstrapped.current = true

    async function bootstrap() {
      const now = Date.now()
      const expiresAt = readSessionExpiry()
      const lastActivity = readLastActivity()

      if (
        !expiresAt ||
        !lastActivity ||
        now >= expiresAt ||
        now >= idleDeadline(lastActivity)
      ) {
        try {
          await authApi.logout()
        } catch {
          // The cookie may already be gone
        }
        endSession()
        return
      }

      try {
        await refreshAccessToken()
        startSession(await authApi.fetchMe(), true)
      } catch {
        endSession()
      }
    }

    void bootstrap()
  }, [startSession, endSession])

  // A refresh that fails mid-session (cookie expired or revoked) ends it
  useEffect(() => onUnauthorized(endSession), [endSession])

  // Check the absolute session deadline and the browser-side idle deadline.
  // The warning countdown updates every second while it is visible.
  useEffect(() => {
    if (status !== "authenticated" || !user) return

    const tick = () => {
      if (expiring.current) return
      const now = Date.now()
      const absolute =
        (user.session_expires_at
          ? new Date(user.session_expires_at).getTime()
          : readSessionExpiry()) ?? null

      const lastActivity = readLastActivity() ?? now
      const idle = idleDeadline(lastActivity)
      const absoluteLeft = absolute
        ? Math.max(0, Math.floor((absolute - now) / 1000))
        : null
      const idleLeft = Math.max(0, Math.floor((idle - now) / 1000))

      if ((absolute !== null && now >= absolute) || now >= idle) {
        expiring.current = true
        setWarning(
          absolute !== null && now >= absolute ? "absolute" : "idle"
        )
        setSecondsLeft(0)
        void forceLogout()
        return
      }

      if (
        absoluteLeft !== null &&
        absoluteLeft <= ABSOLUTE_WARNING_MS / 1000
      ) {
        setWarning("absolute")
        setSecondsLeft(absoluteLeft)
        return
      }
      if (idleLeft <= IDLE_WARNING_MS / 1000) {
        setWarning("idle")
        setSecondsLeft(idleLeft)
        return
      }
      setWarning(null)
    }

    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [status, user, forceLogout, checkNonce])

  // User interaction resets the idle clock, but never the absolute session.
  useEffect(() => {
    if (status !== "authenticated") return

    function markActivity() {
      const now = Date.now()
      if (now - lastActivityWrite.current < 5000) return
      lastActivityWrite.current = now
      writeLastActivity(now)
      setWarning((current) => (current === "idle" ? null : current))
    }

    const events = ["pointerdown", "keydown", "touchstart", "scroll"]
    events.forEach((event) =>
      window.addEventListener(event, markActivity, { passive: true })
    )

    return () => {
      events.forEach((event) => window.removeEventListener(event, markActivity))
    }
  }, [status])

  // Coming back to a discarded/backgrounded tab is not activity — re-check
  // the deadlines immediately instead of silently resetting the idle clock.
  useEffect(() => {
    if (status !== "authenticated") return

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        setCheckNonce((value) => value + 1)
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange)
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange)
  }, [status])

  const staySignedIn = useCallback(() => {
    writeLastActivity()
    setWarning(null)
    setSecondsLeft(0)
  }, [])

  const redirectTo = getRedirect(status, user, pathname)

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo)
  }, [redirectTo, router])

  const login = useCallback(
    async (values: LoginValues) => {
      await authApi.login(values)
      const profile = await authApi.fetchMe()
      startSession(profile)
      return profile
    },
    [startSession]
  )

  const refreshUser = useCallback(async () => {
    const profile = await authApi.fetchMe()
    setUser(profile)
    writeSessionExpiry(profile.session_expires_at)
    return profile
  }, [])

  const logout = useCallback(async () => {
    await forceLogout()
  }, [forceLogout])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      status,
      isLoggedIn: status === "authenticated" && user !== null,
      login,
      logout,
      refreshUser,
    }),
    [user, accessToken, status, login, logout, refreshUser]
  )

  // Hold the page back until the session is known and any redirect has run
  return (
    <AuthContext.Provider value={value}>
      {status === "loading" || redirectTo ? <WorkspaceLoader /> : children}
      {warning ? (
        <SessionTimeoutDialog
          mode={warning}
          secondsLeft={secondsLeft}
          onStay={staySignedIn}
          onSignOut={() => void forceLogout()}
        />
      ) : null}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }

  return context
}
