"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  EllipsisVerticalIcon,
  KeyRoundIcon,
  Loader2Icon,
  LockOpenIcon,
  PhoneIcon,
  Trash2Icon,
  UserCheckIcon,
  UserCogIcon,
  UserXIcon,
} from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useRoles } from "@/hooks/use-roles"
import { getErrorMessage } from "@/lib/api/errors"
import {
  changeUserAccess,
  resetUserPassword,
  updateUserPhone,
  updateUserRole,
  usersKeys,
  type UserAccessAction,
} from "@/lib/api/users"
import type { User } from "@/lib/types"

// Disabling is confirmed in a dialog first, so only these run straight away
type DirectAction = Exclude<UserAccessAction, "disable">

// Wording for each action's toasts, e.g. "Paul Imwene has been unlocked"
const actionText: Record<DirectAction, { done: string; verb: string }> = {
  enable: { done: "enabled", verb: "enable" },
  unlock: { done: "unlocked", verb: "unlock" },
}

type UserRowActionsProps = {
  user: User
  onDisable: () => void
  onDelete: () => void
}

export function UserRowActions({
  user,
  onDisable,
  onDelete,
}: UserRowActionsProps) {
  const queryClient = useQueryClient()
  const name = user.full_name || user.username
  const [resetOpen, setResetOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const [phone, setPhone] = useState(user.phone ?? "")
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [roleOpen, setRoleOpen] = useState(false)
  const [role, setRole] = useState<string>(user.role)
  const [roleError, setRoleError] = useState<string | null>(null)
  const roles = useRoles()

  const mutation = useMutation({
    mutationFn: (action: DirectAction) =>
      changeUserAccess(user.user_id, action),
    onSuccess: (_data, action) => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
      toast.success(`${name} has been ${actionText[action].done}`)
    },
    onError: (error, action) => {
      toast.error(
        getErrorMessage(error, `Couldn't ${actionText[action].verb} ${name}.`)
      )
    },
  })

  const reset = useMutation({
    mutationFn: () => resetUserPassword(user.user_id, password),
    onSuccess: () => {
      toast.success(`${name}'s password has been reset`)
      setPassword("")
      setResetOpen(false)
    },
    onError: (err) =>
      setError(getErrorMessage(err, "Couldn't reset the password.")),
  })

  const saveRole = useMutation({
    mutationFn: () => updateUserRole(user.user_id, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
      toast.success(`${name}'s role updated`)
      setRoleOpen(false)
    },
    onError: (err) =>
      setRoleError(getErrorMessage(err, "Couldn't update the role.")),
  })

  const savePhone = useMutation({
    mutationFn: () => updateUserPhone(user.user_id, phone),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
      toast.success(`${name}'s WhatsApp number saved`)
      setPhoneOpen(false)
    },
    onError: (err) =>
      setPhoneError(getErrorMessage(err, "Couldn't save the phone number.")),
  })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${name}`}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              <EllipsisVerticalIcon />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {user.is_locked && (
            <DropdownMenuItem onSelect={() => mutation.mutate("unlock")}>
              <LockOpenIcon />
              Unlock user
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setResetOpen(true)}>
            <KeyRoundIcon />
            Reset password
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setPhoneOpen(true)}>
            <PhoneIcon />
            WhatsApp phone
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setRoleOpen(true)}>
            <UserCogIcon />
            Change role
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {user.active ? (
            <DropdownMenuItem onSelect={onDisable}>
              <UserXIcon />
              Disable user
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => mutation.mutate("enable")}>
              <UserCheckIcon />
              Enable user
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon />
            Delete user
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">
              Reset {name}&apos;s password
            </DialogTitle>
            <DialogDescription>
              Set a temporary password. They will be asked to change it at the
              next sign-in.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setError(null)
              if (password.length < 8) {
                setError("Use at least 8 characters.")
                return
              }
              reset.mutate()
            }}
            noValidate
          >
            <fieldset disabled={reset.isPending} className="grid gap-2 px-6 py-5">
              <FieldLabel htmlFor={`reset-${user.user_id}`}>
                New password
              </FieldLabel>
              <Input
                id={`reset-${user.user_id}`}
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className="h-11 rounded-xl px-3.5 font-mono"
              />
              <FieldError>{error}</FieldError>
            </fieldset>
            <DialogFooter className="border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl px-5"
                onClick={() => setResetOpen(false)}
                disabled={reset.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl px-5"
                disabled={reset.isPending}
              >
                {reset.isPending && <Loader2Icon className="animate-spin" />}
                Reset password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">
              Change {name}&apos;s role
            </DialogTitle>
            <DialogDescription>
              Permissions are controlled by the role on the Roles page.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setRoleError(null)
              saveRole.mutate()
            }}
          >
            <fieldset
              disabled={saveRole.isPending}
              className="grid gap-2 px-6 py-5"
            >
              <FieldLabel htmlFor={`role-${user.user_id}`}>Role</FieldLabel>
              <select
                id={`role-${user.user_id}`}
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="h-11 rounded-xl border bg-background px-3.5 text-sm"
              >
                {(roles.data ?? []).map((option) => (
                  <option key={option.name} value={option.name}>
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError>{roleError}</FieldError>
            </fieldset>
            <DialogFooter className="border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl px-5"
                onClick={() => setRoleOpen(false)}
                disabled={saveRole.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl px-5"
                disabled={saveRole.isPending}
              >
                {saveRole.isPending && (
                  <Loader2Icon className="animate-spin" />
                )}
                Save role
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={phoneOpen} onOpenChange={setPhoneOpen}>
        <DialogContent className="gap-0 p-0">
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">
              {name}&apos;s WhatsApp number
            </DialogTitle>
            <DialogDescription>
              Used to identify this admin or manager when they message the
              WhatsApp assistant.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setPhoneError(null)
              savePhone.mutate()
            }}
            noValidate
          >
            <fieldset
              disabled={savePhone.isPending}
              className="grid gap-2 px-6 py-5"
            >
              <FieldLabel htmlFor={`phone-${user.user_id}`}>
                Phone number
              </FieldLabel>
              <Input
                id={`phone-${user.user_id}`}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+254 7xx xxx xxx"
                className="h-11 rounded-xl px-3.5"
              />
              <FieldError>{phoneError}</FieldError>
            </fieldset>
            <DialogFooter className="border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl px-5"
                onClick={() => setPhoneOpen(false)}
                disabled={savePhone.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-10 rounded-xl px-5"
                disabled={savePhone.isPending}
              >
                {savePhone.isPending && (
                  <Loader2Icon className="animate-spin" />
                )}
                Save number
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
