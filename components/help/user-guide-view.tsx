"use client"

import type { LucideIcon } from "lucide-react"
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  InfoIcon,
  RocketIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

import {
  GROUP_ORDER,
  QUICK_LINKS,
  SECTIONS,
  type Block,
  type GuideSection,
  type NoteTone,
} from "@/components/help/guide-content"
import { cn } from "@/lib/utils"

const NOTE_STYLES: Record<
  NoteTone,
  { box: string; icon: LucideIcon; iconColor: string }
> = {
  info: {
    box: "border-sky-600/30 bg-sky-50 dark:bg-sky-950/40",
    icon: InfoIcon,
    iconColor: "text-sky-700 dark:text-sky-300",
  },
  tip: {
    box: "border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/40",
    icon: SparklesIcon,
    iconColor: "text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    box: "border-amber-600/40 bg-amber-50 dark:bg-amber-950/40",
    icon: AlertTriangleIcon,
    iconColor: "text-amber-700 dark:text-amber-300",
  },
  admin: {
    box: "border-purple-600/30 bg-purple-50 dark:bg-purple-950/40",
    icon: ShieldCheckIcon,
    iconColor: "text-purple-700 dark:text-purple-300",
  },
}

function roleTone(roles: string) {
  if (roles === "Everyone") return "bg-muted text-muted-foreground"
  if (roles === "Admin only")
    return "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-200"
  return "bg-brand-soft text-brand-ink"
}

function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function BlockView({ block }: { block: Block }) {
  if (block.type === "p") {
    return (
      <p className="text-sm leading-6 text-muted-foreground">
        {inline(block.text)}
      </p>
    )
  }

  if (block.type === "steps") {
    return (
      <ol className="space-y-3">
        {block.items.map((item, index) => (
          <li key={index} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">
              {index + 1}
            </span>
            <span className="pt-0.5 text-sm leading-6 text-muted-foreground">
              {inline(item)}
            </span>
          </li>
        ))}
      </ol>
    )
  }

  if (block.type === "bullets") {
    return (
      <ul className="space-y-2">
        {block.items.map((item, index) => (
          <li
            key={index}
            className="flex gap-2.5 text-sm leading-6 text-muted-foreground"
          >
            <CheckCircle2Icon className="mt-1 size-4 shrink-0 text-brand-ink" />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>
    )
  }

  if (block.type === "table") {
    return (
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[520px] text-left">
          <thead className="bg-muted/50">
            <tr>
              {block.headers.map((header) => (
                <th
                  key={header}
                  className="px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="align-top hover:bg-muted/40">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="px-4 py-3 text-sm leading-6 text-muted-foreground"
                  >
                    {inline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (block.type === "note") {
    const tone = block.tone ?? "info"
    const style = NOTE_STYLES[tone]
    const Icon = style.icon
    return (
      <div className={cn("rounded-xl border p-4", style.box)}>
        <div className="flex gap-3">
          <Icon className={cn("mt-0.5 size-5 shrink-0", style.iconColor)} />
          <div>
            {block.title && (
              <p className="text-sm font-semibold text-foreground">
                {block.title}
              </p>
            )}
            <p className="mt-1 text-sm leading-6 text-foreground/80">
              {inline(block.text)}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {block.items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand-soft px-4 py-2 text-sm font-medium text-brand-ink transition-colors hover:bg-brand/20"
        >
          {item.label}
          <ArrowRightIcon className="size-4" />
        </Link>
      ))}
    </div>
  )
}

function textOf(section: GuideSection) {
  return `${section.title} ${section.summary} ${section.group} ${section.roles ?? ""} ${JSON.stringify(section.blocks)}`.toLowerCase()
}

export function UserGuideView() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState(SECTIONS[0].id)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return SECTIONS
    return SECTIONS.filter((section) => textOf(section).includes(q))
  }, [query])

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      sections: filtered.filter((section) => section.group === group),
    })).filter((entry) => entry.sections.length > 0)
  }, [filtered])

  function scrollTo(id: string) {
    setActiveId(id)
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  function quickStart(id: string) {
    setQuery("")
    window.setTimeout(() => scrollTo(id), 0)
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden xl:block">
        <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
          <div className="border-b p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
                <BookOpenIcon className="size-4" />
              </span>
              <h1 className="text-base font-bold">User Guide</h1>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Every screen, action, and workflow.
            </p>
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto p-3">
            {grouped.map(({ group, sections }) => (
              <div key={group}>
                <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {sections.map((section) => {
                    const Icon = section.icon
                    const active = activeId === section.id
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollTo(section.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                          active
                            ? "bg-brand-soft font-medium text-brand-ink"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active ? "text-brand-ink" : "text-muted-foreground"
                          )}
                        />
                        <span className="truncate">{section.title}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t p-4">
            <p className="text-xs leading-5 text-muted-foreground">
              Need a permission or account change? Contact your MNCPeople
              administrator.
            </p>
          </div>
        </div>
      </aside>

      <main className="min-w-0 space-y-6">
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-amber-100">
                <BookOpenIcon className="size-3.5" /> MNCPeople documentation
              </div>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                User Guide
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                A complete walkthrough of MNCPeople: signing in, managing
                people and leave, running properties and leases, recording
                payments and receipts, handling WhatsApp, and administering
                users and permissions.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  People &amp; property
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  Role-aware
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">
                  Searchable
                </span>
              </div>
            </div>
            <div className="hidden rounded-2xl bg-white/10 p-4 sm:block">
              <RocketIcon className="size-8 text-amber-200" />
            </div>
          </div>

          <div className="mt-6 max-w-xl">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the guide — receipts, leave, WhatsApp, permissions..."
                aria-label="Search the user guide"
                className="h-11 w-full rounded-xl border border-white/20 bg-white/95 pr-4 pl-9 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-amber-300"
              />
            </div>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => quickStart(item.id)}
                className="group flex items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
              >
                <span className="rounded-xl bg-brand-soft p-2 text-brand-ink">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                    {item.text}
                  </span>
                </span>
                <ArrowRightIcon className="mt-1 ml-auto size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand-ink" />
              </button>
            )
          })}
        </div>

        <div className="xl:hidden">
          <label
            htmlFor="guide-jump"
            className="mb-1 block text-xs font-semibold tracking-wide text-muted-foreground uppercase"
          >
            Jump to a section
          </label>
          <select
            id="guide-jump"
            value=""
            onChange={(event) => {
              if (event.target.value) scrollTo(event.target.value)
            }}
            className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
          >
            <option value="">Choose a section...</option>
            {grouped.map(({ group, sections }) => (
              <optgroup key={group} label={group}>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border bg-card p-10 text-center">
            <SearchIcon className="mx-auto mb-3 size-8 text-muted-foreground/50" />
            <p className="text-sm font-medium">No matching guide sections</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different word, such as “receipts”, “leave”, “WhatsApp”, or
              “permissions”.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 text-sm font-medium text-brand-ink hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filtered.map((section) => {
              const Icon = section.icon
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-2xl border bg-card shadow-xs"
                >
                  <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-brand-soft p-2.5 text-brand-ink">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <h2 className="font-heading text-lg font-bold">
                          {section.title}
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {section.summary}
                        </p>
                      </div>
                    </div>
                    {section.roles && (
                      <span
                        className={cn(
                          "w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                          roleTone(section.roles)
                        )}
                      >
                        {section.roles}
                      </span>
                    )}
                  </div>
                  <div className="space-y-5 p-5">
                    {section.blocks.map((block, index) => (
                      <BlockView key={index} block={block} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        <footer className="rounded-2xl border bg-card p-6 text-center shadow-xs">
          <BookOpenIcon className="mx-auto mb-3 size-7 text-brand-ink" />
          <p className="text-sm font-semibold">
            You have reached the end of the guide
          </p>
          <p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            If a permission, email, WhatsApp setup, or session rule is blocking
            you, contact your MNCPeople administrator and include the page, the
            action, and the exact error message.
          </p>
        </footer>
      </main>
    </div>
  )
}
