import { axiosInstance } from "@/lib/axios"
import type { CreateUserValues } from "@/lib/schemas/user"
import type { Permission, Role, User, UserFilters, UserStats } from "@/lib/types"

// Every users query shares this prefix, so one invalidation refreshes them all
export const usersKeys = {
  all: ["users"] as const,
  list: (filters: UserFilters) => ["users", "list", filters] as const,
  stats: ["users", "stats"] as const,
}

// Kept outside `users` so creating or deleting a user doesn't refetch roles
export const rolesKey = ["roles"] as const
export const permissionsKey = ["permissions"] as const

// Axios drops undefined params, so unset filters are left off the URL
export async function fetchUsers(filters: UserFilters) {
  const response = await axiosInstance.get<User[]>("/auth/users", {
    params: filters,
  })
  return response.data
}

export async function fetchUserStats() {
  const response = await axiosInstance.get<UserStats>("/auth/users/stats")
  return response.data
}

export async function deleteUser(userId: string) {
  await axiosInstance.delete(`/auth/users/${userId}`)
}

// New accounts always start on a temporary password the user must replace
export async function createUser(values: CreateUserValues) {
  const response = await axiosInstance.post<User>("/auth/users", {
    ...values,
    must_change_password: true,
  })
  return response.data
}

export async function updateUserRole(userId: string, role: string) {
  const response = await axiosInstance.patch<User>(`/auth/users/${userId}`, {
    role,
  })
  return response.data
}

export async function updateUserPhone(userId: string, phone: string) {
  const response = await axiosInstance.patch<User>(`/auth/users/${userId}`, {
    phone: phone.trim() || null,
  })
  return response.data
}

export async function fetchRoles() {
  const response = await axiosInstance.get<Role[]>("/auth/roles")
  return response.data
}

export type RoleValues = {
  name: string
  label: string
  description?: string | null
  permissions?: string[]
}

export async function createRole(values: RoleValues) {
  const response = await axiosInstance.post<Role>("/auth/roles", values)
  return response.data
}

export async function updateRole(
  name: string,
  values: { label?: string; description?: string | null }
) {
  const response = await axiosInstance.patch<Role>(
    `/auth/roles/${encodeURIComponent(name)}`,
    values
  )
  return response.data
}

export async function deleteRole(name: string) {
  await axiosInstance.delete(`/auth/roles/${encodeURIComponent(name)}`)
}

export async function fetchPermissions() {
  const response = await axiosInstance.get<Permission[]>(
    "/auth/rbac/permissions"
  )
  return response.data
}

export async function fetchRolePermissions(roleName: string) {
  const response = await axiosInstance.get<{ role: string; permissions: string[] }>(
    `/auth/rbac/roles/${encodeURIComponent(roleName)}/permissions`
  )
  return response.data.permissions
}

export async function setRolePermissions(roleName: string, permissions: string[]) {
  const response = await axiosInstance.put<{ role: string; permissions: string[] }>(
    `/auth/rbac/roles/${encodeURIComponent(roleName)}/permissions`,
    { permissions }
  )
  return response.data
}

export type UserAccessAction = "enable" | "disable" | "unlock"

// POST /auth/users/{id}/enable, /disable or /unlock
export async function changeUserAccess(
  userId: string,
  action: UserAccessAction
) {
  await axiosInstance.post(`/auth/users/${userId}/${action}`)
}


export async function resetUserPassword(userId: string, newPassword: string) {
  await axiosInstance.post(
    `/auth/users/${encodeURIComponent(userId)}/reset-password`,
    { new_password: newPassword }
  )
}
