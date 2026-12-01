"use client"

import { CheckIcon, CopyIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/**
 * Shows the one-time username/password pair returned when a staff login is
 * created. The password is never available again, so it gets a copy button
 * and a warning.
 */
export function LoginCredentials({
  username,
  password,
  note,
}: {
  username: string | null
  password: string | null
  note: string | null
}) {
  return (
    <div className="space-y-4">
      {username ? (
        <CredentialField label="Username" value={username} />
      ) : null}
      {password ? (
        <CredentialField label="Temporary password" value={password} />
      ) : null}
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      {password ? (
        <p className="text-xs text-destructive">
          Copy the password now — it won&apos;t be shown again.
        </p>
      ) : null}
    </div>
  )
}

function CredentialField({
  label,
  value,
}: {
  label: string
  value: string | null
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <div className="flex gap-2">
        <Input
          readOnly
          value={value ?? ""}
          className="h-12 rounded-xl px-3.5 font-mono tracking-wide"
        />
        <CopyButton value={value ?? ""} label={`Copy ${label.toLowerCase()}`} />
      </div>
    </div>
  )
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    if (!value) return
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={copied ? "Copied" : label}
      onClick={copy}
      className="size-12 shrink-0 rounded-xl"
    >
      {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
    </Button>
  )
}
