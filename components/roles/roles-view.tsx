"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Loader2Icon, SaveIcon } from "lucide-react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"

import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api/errors"
import {
  fetchPermissions,
  fetchRolePermissions,
  fetchRoles,
  permissionsKey,
  rolesKey,
  setRolePermissions,
} from "@/lib/api/users"
import { formatPermission } from "@/lib/format-permissions"
import { cn } from "@/lib/utils"

export function RolesView() {
  const queryClient = useQueryClient()
  const roles = useQuery({ queryKey: rolesKey, queryFn: fetchRoles })
  const permissions = useQuery({
    queryKey: permissionsKey,
    queryFn: fetchPermissions,
  })
  const [selected, setSelected] = useState<string>("manager")
  const rolePermissions = useQuery({
    queryKey: ["role-permissions", selected],
    queryFn: () => fetchRolePermissions(selected),
    enabled: Boolean(selected),
  })
  const [checked, setChecked] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (rolePermissions.data) setChecked(new Set(rolePermissions.data))
  }, [rolePermissions.data])

  const mutation = useMutation({
    mutationFn: () => setRolePermissions(selected, [...checked]),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["role-permissions", selected],
      })
      toast.success("Role permissions saved")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't save permissions.")),
  })

  const isAdminRole = selected === "admin"
  const grouped = (permissions.data ?? []).reduce<
    Record<string, typeof permissions.data>
  >((acc, permission) => {
    acc[permission.module] = [...(acc[permission.module] ?? []), permission]
    return acc
  }, {})

  function toggle(slug: string) {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access control"
        title="Roles & permissions"
        description="Control what each role can do. Admin always has full access."
      />

      <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Card className="gap-0 rounded-2xl p-2 shadow-xs">
          {roles.isPending ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : (
            <ul className="space-y-1">
              {(roles.data ?? []).map((role) => (
                <li key={role.name}>
                  <button
                    type="button"
                    onClick={() => setSelected(role.name)}
                    className={cn(
                      "w-full rounded-xl px-4 py-3 text-left transition-colors hover:bg-muted",
                      selected === role.name && "bg-brand-soft"
                    )}
                  >
                    <p className="text-sm font-medium">{role.label}</p>
                    <p className="text-xs text-muted-foreground">{role.name}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="gap-0 rounded-2xl p-0 shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 className="font-heading text-lg font-semibold capitalize">
                {selected.replace("_", " ")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAdminRole
                  ? "Administrators always have all permissions."
                  : "Tick the permissions this role should have."}
              </p>
            </div>
            {!isAdminRole ? (
              <Button
                className="h-10 rounded-full px-5"
                disabled={
                  mutation.isPending || rolePermissions.isPending
                }
                onClick={() => mutation.mutate()}
              >
                {mutation.isPending ? (
                  <Loader2Icon className="animate-spin" />
                ) : (
                  <SaveIcon />
                )}
                Save changes
              </Button>
            ) : null}
          </div>

          {permissions.isPending || rolePermissions.isPending ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-10 rounded-xl" />
              ))}
            </div>
          ) : permissions.isError || rolePermissions.isError ? (
            <p className="p-5 text-sm text-destructive">
              {getErrorMessage(
                permissions.error ?? rolePermissions.error,
                "Couldn't load permissions."
              )}
            </p>
          ) : (
            <div className="divide-y">
              {Object.entries(grouped)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([module, perms]) => (
                  <div key={module} className="px-5 py-4">
                    <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {module}
                    </h3>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {(perms ?? []).map((permission) => (
                        <li key={permission.slug}>
                          <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-muted/50">
                            <input
                              type="checkbox"
                              checked={
                                isAdminRole || checked.has(permission.slug)
                              }
                              disabled={isAdminRole}
                              onChange={() => toggle(permission.slug)}
                              className="mt-0.5 accent-emerald-700"
                            />
                            <span>
                              <span className="block text-sm font-medium">
                                {formatPermission(permission.slug)}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {permission.description || permission.slug}
                              </span>
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
