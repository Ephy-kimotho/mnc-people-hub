"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"

import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createRole,
  deleteRole,
  fetchPermissions,
  fetchRolePermissions,
  fetchRoles,
  permissionsKey,
  rolesKey,
  setRolePermissions,
  updateRole,
} from "@/lib/api/users"
import { formatPermission } from "@/lib/format-permissions"
import type { Role } from "@/lib/types"
import { cn } from "@/lib/utils"

// Roles the application itself depends on, so they can be edited but not deleted
const SYSTEM_ROLES = new Set(["admin", "manager", "staff"])

const emptyForm = { name: "", label: "", description: "" }

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50)
}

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

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState(emptyForm)
  const [nameTouched, setNameTouched] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState(emptyForm)
  const [editError, setEditError] = useState<string | null>(null)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    if (rolePermissions.data) setChecked(new Set(rolePermissions.data))
  }, [rolePermissions.data])

  // Keep the selection valid if a role is deleted elsewhere. Skip while a
  // refetch is in flight so a newly created role isn't replaced by the
  // previous list before it arrives.
  useEffect(() => {
    if (roles.isFetching || !roles.data?.length) return
    if (roles.data.some((role) => role.name === selected)) return
    const fallback =
      roles.data.find((role) => role.name === "manager") ?? roles.data[0]
    setSelected(fallback.name)
  }, [roles.data, roles.isFetching, selected])

  const selectedRole: Role | undefined = roles.data?.find(
    (role) => role.name === selected
  )
  const isAdminRole = selected === "admin"
  const isSystemRole = SYSTEM_ROLES.has(selected)

  const savePermissions = useMutation({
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

  const create = useMutation({
    mutationFn: () =>
      createRole({
        name: createForm.name,
        label: createForm.label,
        description: createForm.description || null,
      }),
    onSuccess: (role) => {
      queryClient.setQueryData<Role[]>(rolesKey, (current) => {
        if (!current) return [role]
        return [...current, role].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      })
      void queryClient.invalidateQueries({ queryKey: rolesKey })
      setSelected(role.name)
      setCreateOpen(false)
      setCreateForm(emptyForm)
      setNameTouched(false)
      toast.success("Role created — now choose its permissions")
    },
    onError: (error) =>
      setCreateError(getErrorMessage(error, "Couldn't create the role.")),
  })

  const rename = useMutation({
    mutationFn: () =>
      updateRole(selected, {
        label: editForm.label,
        description: editForm.description || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rolesKey })
      setEditOpen(false)
      toast.success("Role updated")
    },
    onError: (error) =>
      setEditError(getErrorMessage(error, "Couldn't update the role.")),
  })

  const remove = useMutation({
    mutationFn: () => deleteRole(selected),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rolesKey })
      setDeleteOpen(false)
      setSelected("manager")
      toast.success("Role deleted")
    },
    onError: (error) =>
      setDeleteError(getErrorMessage(error, "Couldn't delete the role.")),
  })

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

  function openCreate() {
    setCreateForm(emptyForm)
    setNameTouched(false)
    setCreateError(null)
    setCreateOpen(true)
  }

  function openEdit() {
    if (!selectedRole) return
    setEditForm({
      name: selectedRole.name,
      label: selectedRole.label,
      description: selectedRole.description ?? "",
    })
    setEditError(null)
    setEditOpen(true)
  }

  function openDelete() {
    setDeleteError(null)
    setDeleteOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access control"
        title="Roles & permissions"
        description="Control what each role can do. Admin always has full access."
        action={
          <Button
            className="h-10 self-start rounded-full px-5"
            onClick={openCreate}
          >
            <PlusIcon />
            New role
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Card className="gap-0 rounded-2xl p-2 shadow-xs">
          {roles.isPending ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : roles.isError ? (
            <p className="p-3 text-sm text-destructive">
              {getErrorMessage(roles.error, "Couldn't load roles.")}
            </p>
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
          <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-semibold">
                {selectedRole?.label ?? selected.replaceAll("_", " ")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isAdminRole
                  ? "Administrators always have all permissions."
                  : "Tick the permissions this role should have."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-10 rounded-xl px-4"
                onClick={openEdit}
                disabled={!selectedRole}
              >
                <PencilIcon />
                Edit role
              </Button>
              {!isSystemRole ? (
                <Button
                  variant="outline"
                  className="h-10 rounded-xl px-4 text-destructive hover:text-destructive"
                  onClick={openDelete}
                  disabled={!selectedRole}
                >
                  <Trash2Icon />
                  Delete
                </Button>
              ) : null}
              {!isAdminRole ? (
                <Button
                  className="h-10 rounded-full px-5"
                  disabled={savePermissions.isPending || rolePermissions.isPending}
                  onClick={() => savePermissions.mutate()}
                >
                  {savePermissions.isPending ? (
                    <Loader2Icon className="animate-spin" />
                  ) : (
                    <SaveIcon />
                  )}
                  Save changes
                </Button>
              ) : null}
            </div>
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
                              checked={isAdminRole || checked.has(permission.slug)}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">New role</DialogTitle>
            <DialogDescription>
              Create a role, then tick the permissions it should have.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setCreateError(null)
              if (!/^[a-z][a-z0-9_]*$/.test(createForm.name)) {
                setCreateError(
                  "Name must start with a letter and use lowercase letters, numbers or underscores."
                )
                return
              }
              if (!createForm.label.trim()) {
                setCreateError("Add a display name.")
                return
              }
              create.mutate()
            }}
            noValidate
          >
            <fieldset
              disabled={create.isPending}
              className="grid gap-4 px-6 py-5"
            >
              <div className="grid gap-2">
                <FieldLabel htmlFor="role-label">Display name</FieldLabel>
                <Input
                  id="role-label"
                  value={createForm.label}
                  onChange={(event) => {
                    const label = event.target.value
                    setCreateForm((current) => ({
                      ...current,
                      label,
                      name: nameTouched ? current.name : slugify(label),
                    }))
                  }}
                  placeholder="e.g. Maintenance Supervisor"
                  className="h-11 rounded-xl px-3.5"
                />
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="role-name">Role name</FieldLabel>
                <Input
                  id="role-name"
                  value={createForm.name}
                  onChange={(event) => {
                    setNameTouched(true)
                    setCreateForm((current) => ({
                      ...current,
                      name: event.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9_]/g, ""),
                    }))
                  }}
                  placeholder="maintenance_supervisor"
                  className="h-11 rounded-xl px-3.5 font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Used internally. Lowercase letters, numbers and underscores.
                </p>
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="role-description">Description</FieldLabel>
                <Textarea
                  id="role-description"
                  value={createForm.description}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="What can this role do?"
                  className="min-h-20 rounded-xl"
                />
              </div>
              <FieldError>{createError}</FieldError>
            </fieldset>
            <DialogFooter className="border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl px-5"
                onClick={() => setCreateOpen(false)}
                disabled={create.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl px-5"
                disabled={create.isPending}
              >
                {create.isPending && <Loader2Icon className="animate-spin" />}
                Create role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">Edit role</DialogTitle>
            <DialogDescription>
              Change the display name or description. The role name stays the
              same so existing permissions and users aren&apos;t affected.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setEditError(null)
              if (!editForm.label.trim()) {
                setEditError("Add a display name.")
                return
              }
              rename.mutate()
            }}
            noValidate
          >
            <fieldset disabled={rename.isPending} className="grid gap-4 px-6 py-5">
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-role-name">Role name</FieldLabel>
                <Input
                  id="edit-role-name"
                  value={editForm.name}
                  readOnly
                  className="h-11 rounded-xl bg-muted px-3.5 font-mono"
                />
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-role-label">Display name</FieldLabel>
                <Input
                  id="edit-role-label"
                  value={editForm.label}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      label: event.target.value,
                    }))
                  }
                  className="h-11 rounded-xl px-3.5"
                />
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-role-description">
                  Description
                </FieldLabel>
                <Textarea
                  id="edit-role-description"
                  value={editForm.description}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className="min-h-20 rounded-xl"
                />
              </div>
              <FieldError>{editError}</FieldError>
            </fieldset>
            <DialogFooter className="border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl px-5"
                onClick={() => setEditOpen(false)}
                disabled={rename.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl px-5"
                disabled={rename.isPending}
              >
                {rename.isPending && <Loader2Icon className="animate-spin" />}
                Save role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">
              Delete {selectedRole?.label ?? "role"}?
            </DialogTitle>
            <DialogDescription>
              Its permission assignments will be removed. This can&apos;t be
              undone, and roles assigned to users can&apos;t be deleted.
            </DialogDescription>
          </DialogHeader>
          {deleteError ? (
            <div className="px-6 py-5">
              <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                {deleteError}
              </p>
            </div>
          ) : null}
          <DialogFooter className="border-t px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl px-5"
              onClick={() => setDeleteOpen(false)}
              disabled={remove.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="h-10 rounded-xl px-5"
              onClick={() => {
                setDeleteError(null)
                remove.mutate()
              }}
              disabled={remove.isPending}
            >
              {remove.isPending && <Loader2Icon className="animate-spin" />}
              Delete role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
