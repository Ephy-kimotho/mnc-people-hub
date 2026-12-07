"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  AlertTriangleIcon,
  BotIcon,
  BotOffIcon,
  FileTextIcon,
  Loader2Icon,
  MessageCircleIcon,
  RefreshCwIcon,
  SearchIcon,
  SendIcon,
} from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

import { PageHeader } from "@/components/dashboard/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useWhatsAppConversations,
  useWhatsAppTemplates,
  useWhatsAppThread,
} from "@/hooks/use-whatsapp"
import { getErrorMessage } from "@/lib/api/errors"
import {
  sendWhatsAppText,
  setWhatsAppAiPaused,
  whatsappKeys,
} from "@/lib/api/whatsapp"
import { cn } from "@/lib/utils"
import type { WhatsAppConversation, WhatsAppMessage } from "@/lib/types"

export function WhatsAppInbox() {
  const queryClient = useQueryClient()
  const conversations = useWhatsAppConversations()
  const [selectedPhone, setSelectedPhone] = useState<string>()
  const [search, setSearch] = useState("")
  const [draft, setDraft] = useState("")
  const [templatesOpen, setTemplatesOpen] = useState(false)

  const selected = (conversations.data ?? []).find(
    (conversation) => conversation.phone === selectedPhone
  )
  const thread = useWhatsAppThread(selectedPhone)

  const send = useMutation({
    mutationFn: (message: string) =>
      sendWhatsAppText(selected!.phone, message),
    onSuccess: () => {
      setDraft("")
      void queryClient.invalidateQueries({
        queryKey: whatsappKeys.thread(selected!.phone),
      })
      void queryClient.invalidateQueries({
        queryKey: whatsappKeys.conversations,
      })
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't send the message.")),
  })

  const pause = useMutation({
    mutationFn: () =>
      setWhatsAppAiPaused(selected!.phone, !selected!.ai_paused),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: whatsappKeys.conversations,
      })
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't update AI mode.")),
  })

  const term = search.trim().toLowerCase()
  const filtered = (conversations.data ?? []).filter((conversation) => {
    if (!term) return true
    return [conversation.name, conversation.phone, conversation.subtitle]
      .join(" ")
      .toLowerCase()
      .includes(term)
  })

  function sendDraft() {
    const message = draft.trim()
    if (!message || !selected) return
    send.mutate(message)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Messaging"
        title="WhatsApp Inbox"
        description="Staff and tenant conversations, manual replies and AI take-over."
        action={
          <Button
            variant="outline"
            className="h-10 self-start rounded-full px-5"
            onClick={() => {
              void conversations.refetch()
              if (selectedPhone) void thread.refetch()
            }}
          >
            <RefreshCwIcon />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-xs">
          <div className="border-b p-4">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or number…"
                className="h-10 rounded-full pl-9"
              />
            </div>
          </div>

          {conversations.isPending ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : conversations.isError ? (
            <div className="space-y-3 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                {getErrorMessage(
                  conversations.error,
                  "Couldn't load conversations."
                )}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => conversations.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-muted-foreground">
              <MessageCircleIcon className="size-5 text-brand-ink" />
              {conversations.data?.length
                ? "No conversations match this search."
                : "No WhatsApp messages yet."}
            </div>
          ) : (
            <ul className="max-h-[60vh] divide-y overflow-y-auto">
              {filtered.map((conversation) => (
                <ConversationRow
                  key={conversation.phone}
                  conversation={conversation}
                  selected={conversation.phone === selectedPhone}
                  onSelect={() => {
                    setSelectedPhone(conversation.phone)
                    setDraft("")
                  }}
                />
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex min-h-[60vh] flex-col gap-0 overflow-hidden rounded-2xl py-0 shadow-xs">
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center text-muted-foreground">
              <MessageCircleIcon className="size-10 opacity-30" />
              <p className="text-sm">Select a conversation to view the thread.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 border-b px-5 py-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-sm font-bold text-brand-ink">
                  {selected.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading font-semibold">
                    {selected.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {selected.phone} · {selected.subtitle}
                  </p>
                </div>
                <Badge variant="secondary" className="rounded-full capitalize">
                  {selected.contact_type}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full",
                    selected.window_open
                      ? "border-emerald-600/30 text-emerald-700 dark:text-emerald-300"
                      : "border-destructive/30 text-destructive"
                  )}
                >
                  {selected.window_open ? "24h window open" : "Window closed"}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={pause.isPending}
                  onClick={() => pause.mutate()}
                >
                  {pause.isPending ? (
                    <Loader2Icon className="animate-spin" />
                  ) : selected.ai_paused ? (
                    <BotIcon />
                  ) : (
                    <BotOffIcon />
                  )}
                  {selected.ai_paused ? "Resume AI" : "Take over"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => setTemplatesOpen(true)}
                >
                  <FileTextIcon />
                  Templates
                </Button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 px-5 py-5">
                {thread.isPending ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }, (_, index) => (
                      <Skeleton
                        key={index}
                        className={cn(
                          "h-14 rounded-2xl",
                          index % 2 ? "ml-auto w-2/3" : "w-3/4"
                        )}
                      />
                    ))}
                  </div>
                ) : thread.isError ? (
                  <p className="text-sm text-muted-foreground">
                    {getErrorMessage(thread.error, "Couldn't load this thread.")}
                  </p>
                ) : (thread.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No messages in this thread.
                  </p>
                ) : (
                  (thread.data ?? []).map((message) => (
                    <MessageBubble
                      key={`${message.id}-${message.created_at}`}
                      message={message}
                    />
                  ))
                )}
              </div>

              <div className="border-t p-4">
                {!selected.window_open ? (
                  <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                    The 24-hour window is closed. Only an approved template can
                    be sent to this number.
                  </div>
                ) : null}
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault()
                        sendDraft()
                      }
                    }}
                    rows={2}
                    disabled={!selected.window_open || send.isPending}
                    placeholder={
                      selected.window_open
                        ? "Type a reply… (Enter to send, Shift+Enter for a new line)"
                        : "Window closed — use an approved template"
                    }
                    className="min-h-11 flex-1 resize-none rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <Button
                    className="h-11 rounded-xl px-5"
                    disabled={
                      !selected.window_open || !draft.trim() || send.isPending
                    }
                    onClick={sendDraft}
                  >
                    {send.isPending ? (
                      <Loader2Icon className="animate-spin" />
                    ) : (
                      <SendIcon />
                    )}
                    Send
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <TemplatesDialog
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
      />
    </div>
  )
}

function ConversationRow({
  conversation,
  selected,
  onSelect,
}: {
  conversation: WhatsAppConversation
  selected: boolean
  onSelect: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
          selected && "bg-brand-soft/70"
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-sm font-bold">
          {conversation.name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">
              {conversation.name}
            </span>
            <span
              className={cn(
                "size-2 shrink-0 rounded-full",
                conversation.window_open ? "bg-emerald-500" : "bg-muted-foreground/40"
              )}
            />
            <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
              {conversation.last_message_at
                ? format(new Date(conversation.last_message_at), "d MMM HH:mm")
                : ""}
            </span>
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <Badge variant="outline" className="rounded-full py-0 text-[10px] capitalize">
              {conversation.contact_type}
            </Badge>
            <span className="truncate text-xs text-muted-foreground">
              {conversation.last_message ?? conversation.subtitle}
            </span>
          </span>
        </span>
      </button>
    </li>
  )
}

function MessageBubble({ message }: { message: WhatsAppMessage }) {
  const outbound = message.direction === "outbound"
  const text = message.message_text ?? ""

  return (
    <div className={cn("flex", outbound ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-xs sm:max-w-[70%]",
          outbound
            ? "bg-emerald-800 text-white"
            : "border bg-card text-card-foreground"
        )}
      >
        <p className="whitespace-pre-wrap break-words">{text}</p>
        <p
          className={cn(
            "mt-1 text-[10px]",
            outbound ? "text-white/60" : "text-muted-foreground"
          )}
        >
          {format(new Date(message.created_at), "d MMM, HH:mm")}
        </p>
      </div>
    </div>
  )
}

function TemplatesDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const templates = useWhatsAppTemplates()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 rounded-2xl p-0 sm:max-w-md">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            WhatsApp templates
          </DialogTitle>
          <DialogDescription>
            Approved once in Meta Business Manager, then reused for proactive
            messages outside the 24-hour window.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto px-6 py-5">
          {templates.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 rounded-xl" />
              ))}
            </div>
          ) : templates.isError ? (
            <p className="text-sm text-muted-foreground">
              {getErrorMessage(
                templates.error,
                "Couldn't load the template names."
              )}
            </p>
          ) : (
            <ul className="divide-y">
              {(templates.data ?? []).map((template) => (
                <li
                  key={template.name}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {template.label}
                    </p>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      {template.name}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 rounded-full">
                    {template.variables} variables
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl border bg-muted/50 p-3 text-xs text-muted-foreground">
            Template approval, language and variable mapping are managed in the
            Meta WhatsApp Manager. Opt-in is captured when the person messages
            the business number first, or when a staff/tenant phone is added by
            an administrator.
          </div>
        </div>
        <div className="flex justify-end border-t px-6 py-4">
          <Button className="h-10 rounded-xl px-5" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
