"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { KeyRoundIcon, Loader2Icon } from "lucide-react"
import { useState } from "react"

import { LoginCredentials } from "@/components/staff/login-credentials"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createStaffLogin,
  staffKeys,
  type StaffLoginResult,
} from "@/lib/api/staff"
import { usersKeys } from "@/lib/api/users"
import { canManageStaff } from "@/lib/permissions"
import type { StaffMember } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

/**
 * Admin-only card on a staff profile. Staff accounts can't be created from
 * the Users page because they must be linked to a staff record, otherwise
 * the account has no staff_id and can't submit leave.
 */
export function StaffLoginCard({ staff }: { staff: StaffMember }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<StaffLoginResult>()

  const mutation = useMutation({
    mutationFn: () => createStaffLogin(staff.staff_id),
    onSuccess: (data) => setResult(data),
  })

  if (!canManageStaff(user) || staff.auth_role) return null

  // Refresh only after the dialog closes, so the generated password isn't
  // unmounted the moment the staff query says auth_role is now set.
  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      mutation.reset()
      setResult(undefined)
      void queryClient.invalidateQueries({ queryKey: staffKeys.all })
      void queryClient.invalidateQueries({ queryKey: usersKeys.all })
    }
  }

  const firstName = staff.full_name.split(" ")[0]

  return (
    <>
      <Card className="gap-4 rounded-2xl p-6 shadow-xs">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
            <KeyRoundIcon className="size-5 text-brand-ink" />
            Login access
          </h2>
          <p className="text-sm text-muted-foreground">
            {firstName} doesn&apos;t have a login yet. Create one so they can
            submit leave and view their own requests.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-11 self-start rounded-full px-5"
          onClick={() => setOpen(true)}
        >
          <KeyRoundIcon />
          Create login
        </Button>
      </Card>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 rounded-2xl p-0 sm:max-w-md"
        >
          <DialogHeader className="gap-1 border-b px-6 py-5">
            <DialogTitle className="text-lg font-semibold">
              {result ? "Login created" : "Create staff login"}
            </DialogTitle>
            <DialogDescription>
              {result
                ? `Share these details with ${staff.full_name}.`
                : `A username and temporary password will be generated for ${staff.full_name}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-6 py-5">
            {result ? (
              <LoginCredentials
                username={result.username}
                password={result.password}
                note={result.note}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                The login gets role <strong>staff</strong>, linked to this
                profile. They&apos;ll only see their own leave, the team leave
                calendar, announcements and their profile.
              </p>
            )}

            {mutation.isError ? (
              <p className="text-sm text-destructive">
                {getErrorMessage(mutation.error, "Couldn't create the login.")}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 border-t px-6 py-4">
            {result ? (
              <Button
                className="h-11 rounded-xl px-6"
                onClick={() => handleOpenChange(false)}
              >
                Done
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  className="h-11 px-5"
                  disabled={mutation.isPending}
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="h-11 rounded-xl px-6"
                  disabled={mutation.isPending}
                  onClick={() => mutation.mutate()}
                >
                  {mutation.isPending ? (
                    <Loader2Icon className="animate-spin" />
                  ) : (
                    <KeyRoundIcon />
                  )}
                  {mutation.isPending ? "Creating…" : "Create login"}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
