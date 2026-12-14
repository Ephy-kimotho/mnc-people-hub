import type { AuthUser, LeaveRequest, RoleName } from "@/lib/types"

type Viewer =
  | Pick<AuthUser, "role" | "staff_id" | "permissions">
  | null
  | undefined

// Pages limited to some roles, matched by path prefix. Pages not listed are
// open to everyone signed in. Used by the sidebar and the page guard.
const restrictedPages: {
  href: string
  roles?: RoleName[]
  permission?: string
}[] = [
  { href: "/users", permission: "user:manage", roles: ["admin"] },
  { href: "/roles", permission: "user:manage", roles: ["admin"] },
  { href: "/locations", roles: ["admin", "manager"] },
  { href: "/staff", roles: ["admin", "manager"] },
  { href: "/property", permission: "property:view", roles: ["admin", "manager"] },
  { href: "/settings", permission: "settings:manage", roles: ["admin"] },
  { href: "/audit", permission: "audit:view", roles: ["admin"] },
  { href: "/notifications", roles: ["admin", "manager"] },
  { href: "/whatsapp", permission: "whatsapp:view", roles: ["admin", "manager"] },
]

export function hasPermission(user: Viewer, permission: string) {
  if (!user) return false
  if (user.role === "admin") return true
  if (!user.permissions) return false
  if (user.permissions.includes("*")) return true
  if (user.permissions.includes(permission)) return true
  const module = permission.split(":")[0]
  return user.permissions.includes(`${module}:*`)
}

export function canAccessPage(user: Viewer, pathname: string) {
  if (!user) return false
  // Staff can't browse the directory but can open their own profile
  if (user.role === "staff" && pathname === ownProfilePath(user)) return true
  const page = restrictedPages.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`)
  )
  if (!page) return true
  if (page.permission && hasPermission(user, page.permission)) return true
  return page.roles?.includes(user.role) ?? false
}

export function ownProfilePath(user: Viewer) {
  return user?.staff_id ? `/staff/${user.staff_id}` : undefined
}

// Property portfolio: managers and admins only
export function canAccessProperty(user: Viewer) {
  return (
    hasPermission(user, "property:view") ||
    user?.role === "admin" ||
    user?.role === "manager"
  )
}

export function canManageProperty(user: Viewer) {
  return (
    hasPermission(user, "property:manage") ||
    user?.role === "admin" ||
    user?.role === "manager"
  )
}

// Adding, editing and deleting staff records, photos and documents
export function canManageStaff(user: Viewer) {
  return hasPermission(user, "staff:manage") || user?.role === "admin"
}

// Approving, rejecting and recalling anyone's leave
export function canReviewLeave(user: Viewer) {
  return (
    hasPermission(user, "leave:review") ||
    user?.role === "admin" ||
    user?.role === "manager"
  )
}

// Staff only see their own requests
export function canSeeLeave(user: Viewer, request: LeaveRequest) {
  return canReviewLeave(user) || isOwnLeave(user, request)
}

// Reviewers can recall any request; staff can recall their own
export function canRecallLeave(user: Viewer, request: LeaveRequest) {
  return canReviewLeave(user) || isOwnLeave(user, request)
}

function isOwnLeave(user: Viewer, request: LeaveRequest) {
  return Boolean(user?.staff_id) && request.staffId === user?.staff_id
}

// Team-wide figures on the overview; staff get their own figures instead
export function canSeeTeamOverview(user: Viewer) {
  return canReviewLeave(user)
}

// Staff accounts only work with their own leave and profile
export function isStaffRole(user: Viewer) {
  return user?.role === "staff"
}
