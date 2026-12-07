"use client"

import { ClockIcon, LogOutIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export type SessionWarningMode = "idle" | "absolute"

export function SessionTimeoutDialog({
  mode,
  secondsLeft,
  onStay,
  onSignOut,
}: {
  mode: SessionWarningMode
  secondsLeft: number
  onStay: () => void
  onSignOut: () => void
}) {
  const minutes = Math.floor(Math.max(secondsLeft, 0) / 60)
  const seconds = Math.max(secondsLeft, 0) % 60
  const countdown = `${minutes}:${seconds.toString().padStart(2, "0")}`

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 rounded-2xl p-0 sm:max-w-md"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <ClockIcon className="size-5 text-brand-ink" />
            {mode === "absolute" ? "Session ending" : "Still there?"}
          </DialogTitle>
          <DialogDescription>
            {mode === "absolute"
              ? "Your 8-hour session limit has been reached. Sign in again to continue."
              : "You've been inactive. For security, you'll be signed out automatically."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <p className="font-heading text-3xl font-bold tabular-nums">
            {countdown}
          </p>
          <p className="text-sm text-muted-foreground">
            {mode === "absolute"
              ? "The absolute session limit cannot be extended."
              : "Choose Stay signed in to keep working, or sign out now."}
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t px-6 py-4">
          {mode === "idle" ? (
            <Button className="h-11 rounded-xl px-5" onClick={onStay}>
              Stay signed in
            </Button>
          ) : null}
          <Button
            variant={mode === "idle" ? "outline" : "default"}
            className="h-11 rounded-xl px-5"
            onClick={onSignOut}
          >
            <LogOutIcon />
            Sign out now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
