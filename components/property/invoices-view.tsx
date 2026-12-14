"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { DownloadIcon, Loader2Icon, PlusIcon } from "lucide-react"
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useInvoices, useLeases } from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createInvoice,
  fetchInvoicePdf,
  propertyKeys,
  updateInvoice,
  voidInvoice,
} from "@/lib/api/properties"
import { formatCurrency, formatDate } from "@/lib/format"
import { hasPermission } from "@/lib/permissions"
import type { Invoice } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

const inputClass = "h-11 rounded-xl px-3.5"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

const statusTone: Record<string, string> = {
  Draft: "border-border bg-muted text-muted-foreground",
  Sent: "border-sky-600/30 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200",
  Paid: "border-emerald-700/30 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
  Void: "border-destructive/30 bg-destructive/10 text-destructive",
}

export function InvoicesView() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const invoices = useInvoices({})
  const canManage = hasPermission(user, "invoice:manage")
  const canVoid = hasPermission(user, "invoice:void")
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Invoice>()

  const voidMutation = useMutation({
    mutationFn: (id: string) => voidInvoice(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success("Invoice voided")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't void the invoice.")),
  })

  async function download(invoice: Invoice) {
    try {
      const blob = await fetchInvoicePdf(invoice.invoice_id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${invoice.invoice_number}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't download the invoice."))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing"
        title="Invoices"
        description="Raise invoices for rent and other charges, with automatic numbering and PDFs."
        action={
          canManage ? (
            <Button
              className="h-10 self-start rounded-full px-5"
              onClick={() => {
                setEditing(undefined)
                setOpen(true)
              }}
            >
              <PlusIcon />
              New invoice
            </Button>
          ) : undefined
        }
      />

      {invoices.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : invoices.isError ? (
        <p className="text-sm text-destructive">
          {getErrorMessage(invoices.error, "Couldn't load invoices.")}
        </p>
      ) : (invoices.data ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No invoices yet.
        </div>
      ) : (
        <ul className="grid gap-3">
          {(invoices.data ?? []).map((invoice) => (
            <li key={invoice.invoice_id}>
              <Card className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 shadow-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">
                      {invoice.invoice_number}
                    </span>
                    <Badge
                      variant="outline"
                      className={`rounded-full ${statusTone[invoice.status] ?? ""}`}
                    >
                      {invoice.status}
                    </Badge>
                    <span>•</span>
                    <span>Issued {formatDate(invoice.issue_date)}</span>
                    {invoice.due_date ? (
                      <span>· Due {formatDate(invoice.due_date)}</span>
                    ) : null}
                  </div>
                  <p className="mt-2 font-heading text-lg font-semibold">
                    {invoice.tenant_name || "Tenant"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[invoice.property_alias, invoice.unit_label, invoice.period_key]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {invoice.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {invoice.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="font-heading text-xl font-bold">
                    {formatCurrency(invoice.amount_kes)}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => download(invoice)}
                    >
                      <DownloadIcon />
                      PDF
                    </Button>
                    {canManage && invoice.status !== "Void" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => {
                          setEditing(invoice)
                          setOpen(true)
                        }}
                      >
                        Edit
                      </Button>
                    ) : null}
                    {canVoid && invoice.status !== "Void" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-destructive"
                        disabled={voidMutation.isPending}
                        onClick={() => voidMutation.mutate(invoice.invoice_id)}
                      >
                        Void
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <InvoiceDialog
          invoice={editing}
          canVoid={canVoid}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  )
}

function InvoiceDialog({
  invoice,
  canVoid,
  onClose,
}: {
  invoice?: Invoice
  canVoid: boolean
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const leases = useLeases({})
  const [leaseId, setLeaseId] = useState(invoice?.lease_id ?? "")
  const [period, setPeriod] = useState(invoice?.period_key ?? "")
  const [issueDate, setIssueDate] = useState(
    invoice?.issue_date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  )
  const [dueDate, setDueDate] = useState(invoice?.due_date?.slice(0, 10) ?? "")
  const [amount, setAmount] = useState(
    invoice ? String(invoice.amount_kes) : ""
  )
  const [description, setDescription] = useState(invoice?.description ?? "")
  const [notes, setNotes] = useState(invoice?.notes ?? "")
  const [status, setStatus] = useState(invoice?.status ?? "Draft")

  const activeLeases = (leases.data ?? []).filter(
    (lease) => lease.status === "Active"
  )
  const selectedLease = activeLeases.find((lease) => lease.lease_id === leaseId)

  const mutation = useMutation({
    mutationFn: () => {
      const values = {
        period_key: period || undefined,
        issue_date: issueDate || undefined,
        due_date: dueDate || undefined,
        amount_kes: Number(amount) || 0,
        description: description || undefined,
        notes: notes || undefined,
        status,
      }
      return invoice
        ? updateInvoice(invoice.invoice_id, values)
        : createInvoice({
            lease_id: leaseId,
            period_key: values.period_key,
            issue_date: values.issue_date,
            due_date: values.due_date,
            amount_kes: values.amount_kes || undefined,
            description: values.description,
            notes: values.notes,
          })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success(invoice ? "Invoice updated" : "Invoice created")
      onClose()
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't save the invoice.")),
  })

  function pickLease(id: string) {
    setLeaseId(id)
    const lease = activeLeases.find((item) => item.lease_id === id)
    if (lease && !amount && lease.monthly_rent_kes) {
      setAmount(String(lease.monthly_rent_kes))
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            {invoice ? `Edit ${invoice.invoice_number}` : "New invoice"}
          </DialogTitle>
          <DialogDescription>
            Invoice numbers are generated automatically.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (!invoice && !leaseId) {
              toast.error("Choose a lease.")
              return
            }
            mutation.mutate()
          }}
          noValidate
        >
          <fieldset
            disabled={mutation.isPending}
            className="grid gap-4 px-6 py-5 sm:grid-cols-2"
          >
            {!invoice ? (
              <div className="grid gap-2 sm:col-span-2">
                <FieldLabel htmlFor="inv-lease" className={labelClass}>
                  Lease
                </FieldLabel>
                <select
                  id="inv-lease"
                  value={leaseId}
                  onChange={(event) => pickLease(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select lease…</option>
                  {activeLeases.map((lease) => (
                    <option key={lease.lease_id} value={lease.lease_id}>
                      {lease.tenant_company_name ||
                        lease.tenant_full_name ||
                        "Tenant"}{" "}
                      · {lease.property_alias} {lease.unit_label}
                    </option>
                  ))}
                </select>
                {selectedLease ? (
                  <p className="text-xs text-muted-foreground">
                    Monthly rent{" "}
                    {formatCurrency(selectedLease.monthly_rent_kes ?? 0)}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="grid gap-2">
              <FieldLabel htmlFor="inv-period" className={labelClass}>
                Period
              </FieldLabel>
              <Input
                id="inv-period"
                type="month"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="inv-amount" className={labelClass}>
                Amount (KES)
              </FieldLabel>
              <Input
                id="inv-amount"
                type="number"
                min="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="inv-issue" className={labelClass}>
                Issue date
              </FieldLabel>
              <Input
                id="inv-issue"
                type="date"
                value={issueDate}
                onChange={(event) => setIssueDate(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="inv-due" className={labelClass}>
                Due date
              </FieldLabel>
              <Input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={inputClass}
              />
            </div>
            {invoice ? (
              <div className="grid gap-2 sm:col-span-2">
                <FieldLabel htmlFor="inv-status" className={labelClass}>
                  Status
                </FieldLabel>
                <select
                  id="inv-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={inputClass}
                >
                  {["Draft", "Sent", "Paid", ...(canVoid ? ["Void"] : [])].map(
                    (option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    )
                  )}
                </select>
              </div>
            ) : null}
            <div className="grid gap-2 sm:col-span-2">
              <FieldLabel htmlFor="inv-desc" className={labelClass}>
                Description
              </FieldLabel>
              <Textarea
                id="inv-desc"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Rent for December 2026"
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <FieldLabel htmlFor="inv-notes" className={labelClass}>
                Notes
              </FieldLabel>
              <Textarea
                id="inv-notes"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </fieldset>
          <DialogFooter className="border-t px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl px-5"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-10 rounded-xl px-5"
              disabled={mutation.isPending}
            >
              {mutation.isPending && <Loader2Icon className="animate-spin" />}
              Save invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
