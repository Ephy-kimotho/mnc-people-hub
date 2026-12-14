"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  DownloadIcon,
  Loader2Icon,
  PlusIcon,
  SearchIcon,
} from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

import { PageHeader } from "@/components/dashboard/page-header"
import { RentPaymentDialog } from "@/components/property/rent-payment-dialog"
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
import { useAllRentPayments, useRentCollection } from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  fetchRentReceipt,
  fetchRentReceiptPdf,
  propertyKeys,
  updateRentPayment,
  voidRentPayment,
} from "@/lib/api/properties"
import { formatCurrency, formatDate } from "@/lib/format"
import { hasPermission } from "@/lib/permissions"
import type { RentCollection, RentPaymentListItem } from "@/lib/types"
import { useAuth } from "@/providers/auth-provider"

const inputClass = "h-10 rounded-xl px-3"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

const methodLabels: Record<string, string> = {
  mpesa: "M-Pesa",
  cash: "Cash",
  bank: "Bank transfer",
  cheque: "Cheque",
}

function methodLabel(method: string | null) {
  return method ? methodLabels[method] ?? method : "—"
}

function paymentStatus(payment: RentPaymentListItem) {
  if (payment.voided_at) {
    return {
      label: "Void",
      tone: "border-destructive/30 bg-destructive/10 text-destructive",
    }
  }
  const expected = Number(payment.expected_kes ?? 0)
  const paid = Number(payment.period_paid_kes ?? 0)
  if (expected > 0 && paid + 0.01 < expected) {
    return {
      label: "Partial payment",
      tone: "border-amber-600/30 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
    }
  }
  if (expected > 0) {
    return {
      label: "Paid",
      tone: "border-emerald-700/30 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
    }
  }
  return {
    label: "Recorded",
    tone: "border-border bg-muted text-muted-foreground",
  }
}

export function PaymentsView() {
  const { user } = useAuth()
  const canManage = hasPermission(user, "payment:manage")
  const todayPeriod = format(new Date(), "yyyy-MM")
  const [period, setPeriod] = useState(todayPeriod)
  const [search, setSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [paymentRow, setPaymentRow] = useState<RentCollection>()

  const payments = useAllRentPayments(period || undefined)
  const rent = useRentCollection(period)

  const paymentRows = payments.data ?? []
  const activePayments = paymentRows.filter((payment) => !payment.voided_at)
  const voidedCount = paymentRows.length - activePayments.length
  const collected = activePayments.reduce(
    (sum, payment) => sum + Number(payment.amount_kes ?? 0),
    0
  )
  const collection = period ? rent.data ?? [] : []
  const outstanding = collection.reduce(
    (sum, row) =>
      sum + Math.max(0, Number(row.expected_kes ?? 0) - Number(row.paid_kes ?? 0)),
    0
  )

  const term = search.trim().toLowerCase()
  const filtered = paymentRows.filter((payment) => {
    if (!term) return true
    return [
      payment.tenant_full_name,
      payment.tenant_company_name,
      payment.property_alias,
      payment.unit_label,
      payment.period_key,
      payment.receipt_number,
      payment.payment_ref,
      payment.payment_method,
      payment.void_reason,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(term)
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Rent ledger"
        title="Payments & receipts"
        description="Every rent payment and automatic receipt. Partial payments are allowed and balances update automatically."
        action={
          canManage ? (
            <Button
              className="h-10 self-start rounded-full px-5"
              onClick={() => {
                if (!period) setPeriod(todayPeriod)
                setPickerOpen(true)
              }}
            >
              <PlusIcon />
              Record payment
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="gap-2 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Receipts issued
          </p>
          <p className="font-heading text-2xl font-bold">
            {payments.isPending ? "…" : activePayments.length}
          </p>
          <p className="text-xs text-muted-foreground">
            {period ? period : "All months"}
            {voidedCount > 0 ? ` · ${voidedCount} voided` : ""}
          </p>
        </Card>
        <Card className="gap-2 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Collected
          </p>
          <p className="font-heading text-2xl font-bold">
            {payments.isPending ? "…" : formatCurrency(collected)}
          </p>
          <p className="text-xs text-muted-foreground">
            Excludes voided payments
          </p>
        </Card>
        <Card className="gap-2 rounded-2xl p-5 shadow-xs">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Outstanding
          </p>
          <p className="font-heading text-2xl font-bold">
            {!period ? "—" : rent.data ? formatCurrency(outstanding) : "…"}
          </p>
          <p className="text-xs text-muted-foreground">
            {period
              ? `${collection.length} active ${collection.length === 1 ? "lease" : "leases"}`
              : "Choose a month to see balances"}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tenant, property, unit, receipt no. or reference…"
            className="h-11 rounded-full pl-9"
          />
        </div>
        <Input
          type="month"
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="h-11 w-44 rounded-xl"
          aria-label="Payment period"
        />
        <Button
          variant={period === "" ? "default" : "outline"}
          className="h-11 rounded-full px-4"
          onClick={() => setPeriod("")}
        >
          All months
        </Button>
      </div>

      {payments.isPending ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : payments.isError ? (
        <p className="text-sm text-destructive">
          {getErrorMessage(payments.error, "Couldn't load payments.")}
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          {paymentRows.length === 0
            ? "No rent payments recorded for this period."
            : "No payments match your search."}
        </div>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((payment) => (
            <PaymentCard
              key={payment.payment_id}
              payment={payment}
              canManage={canManage}
            />
          ))}
        </ul>
      )}

      <PaymentPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        period={period || todayPeriod}
        onPick={(row) => {
          setPaymentRow(row)
          setPickerOpen(false)
        }}
      />
      <RentPaymentDialog
        open={Boolean(paymentRow)}
        onOpenChange={(next) => !next && setPaymentRow(undefined)}
        row={paymentRow}
        period={paymentRow?.period_key ?? (period || todayPeriod)}
      />
    </div>
  )
}

function PaymentCard({
  payment,
  canManage,
}: {
  payment: RentPaymentListItem
  canManage: boolean
}) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("mpesa")
  const [reference, setReference] = useState("")
  const [paidAt, setPaidAt] = useState("")
  const [notes, setNotes] = useState("")
  const [voiding, setVoiding] = useState(false)
  const [reason, setReason] = useState("")

  const status = paymentStatus(payment)
  const tenant =
    payment.tenant_full_name || payment.tenant_company_name || "Tenant"
  const expected = Number(payment.expected_kes ?? 0)
  const periodPaid = Number(payment.period_paid_kes ?? 0)
  const periodOutstanding = Math.max(0, expected - periodPaid)

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
  }

  const update = useMutation({
    mutationFn: () =>
      updateRentPayment(payment.payment_id, {
        amount_kes: Number(amount),
        payment_method: method,
        payment_ref: reference || undefined,
        paid_at: paidAt || undefined,
        notes: notes || undefined,
      }),
    onSuccess: () => {
      refresh()
      setEditing(false)
      toast.success("Payment updated")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't update the payment.")),
  })

  const remove = useMutation({
    mutationFn: () =>
      voidRentPayment(payment.payment_id, reason || "Voided by staff"),
    onSuccess: () => {
      refresh()
      setVoiding(false)
      setReason("")
      toast.success("Payment voided")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't void the payment.")),
  })

  async function downloadReceiptPdf() {
    try {
      const blob = await fetchRentReceiptPdf(payment.payment_id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${payment.receipt_number || payment.payment_id}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't download the receipt PDF."))
    }
  }

  async function openReceipt() {
    try {
      const blob = await fetchRentReceipt(payment.payment_id)
      const url = URL.createObjectURL(blob)
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't open the receipt."))
    }
  }

  function startEdit() {
    setEditing(true)
    setVoiding(false)
    setAmount(String(payment.amount_kes))
    setMethod(payment.payment_method || "mpesa")
    setReference(payment.payment_ref || "")
    setPaidAt(payment.paid_at.slice(0, 10))
    setNotes(payment.notes || "")
  }

  return (
    <li>
      <Card className="gap-0 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono font-medium text-foreground">
                {payment.receipt_number || "No receipt number"}
              </span>
              <Badge
                variant="outline"
                className={`rounded-full ${status.tone}`}
              >
                {status.label}
              </Badge>
              <span>·</span>
              <span>Paid {formatDate(payment.paid_at.slice(0, 10))}</span>
              <span>· Period {payment.period_key}</span>
            </div>
            <p className="mt-2 font-heading text-lg font-semibold">{tenant}</p>
            <p className="text-sm text-muted-foreground">
              {[payment.property_alias, payment.unit_label]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {expected > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Period paid {formatCurrency(periodPaid)} of{" "}
                {formatCurrency(expected)}
                {periodOutstanding > 0
                  ? ` · ${formatCurrency(periodOutstanding)} outstanding`
                  : ""}
              </p>
            ) : null}
            {payment.notes ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {payment.notes}
              </p>
            ) : null}
            {payment.void_reason ? (
              <p className="mt-1 text-xs text-destructive">
                Voided: {payment.void_reason}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col items-end gap-2">
            <p className="font-heading text-xl font-bold">
              {formatCurrency(payment.amount_kes)}
            </p>
            <p className="text-xs text-muted-foreground">
              {methodLabel(payment.payment_method)} ·{" "}
              {payment.payment_ref || "no reference"}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={openReceipt}
              >
                Receipt
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={downloadReceiptPdf}
              >
                <DownloadIcon />
                PDF
              </Button>
              {canManage && !payment.voided_at ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={startEdit}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-destructive"
                    onClick={() => {
                      setVoiding(true)
                      setEditing(false)
                      setReason("")
                    }}
                  >
                    Void
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {editing ? (
          <div className="mt-4 grid gap-3 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
            <div className="grid gap-1">
              <FieldLabel className={labelClass}>Amount (KES)</FieldLabel>
              <Input
                type="number"
                min="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-1">
              <FieldLabel className={labelClass}>Method</FieldLabel>
              <select
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                className={inputClass}
              >
                {["mpesa", "cash", "bank", "cheque"].map((option) => (
                  <option key={option} value={option}>
                    {methodLabel(option)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <FieldLabel className={labelClass}>Reference</FieldLabel>
              <Input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-1">
              <FieldLabel className={labelClass}>Paid on</FieldLabel>
              <Input
                type="date"
                value={paidAt}
                onChange={(event) => setPaidAt(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-1 sm:col-span-2">
              <FieldLabel className={labelClass}>Notes</FieldLabel>
              <Textarea
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={update.isPending}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={update.isPending || !(Number(amount) > 0)}
                onClick={() => update.mutate()}
              >
                {update.isPending && (
                  <Loader2Icon className="animate-spin" />
                )}
                Save payment
              </Button>
            </div>
          </div>
        ) : null}

        {voiding ? (
          <div className="mt-4 space-y-2 rounded-xl border border-destructive/30 p-4">
            <FieldLabel htmlFor={`void-${payment.payment_id}`}>
              Reason for voiding
            </FieldLabel>
            <Input
              id={`void-${payment.payment_id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={inputClass}
              placeholder="Wrong amount, duplicate, bounced…"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVoiding(false)}
                disabled={remove.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {remove.isPending && (
                  <Loader2Icon className="animate-spin" />
                )}
                Void payment
              </Button>
            </div>
          </div>
        ) : null}
      </Card>
    </li>
  )
}

function PaymentPickerDialog({
  open,
  onOpenChange,
  period,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  period: string
  onPick: (row: RentCollection) => void
}) {
  const rent = useRentCollection(period)
  const [leaseId, setLeaseId] = useState("")
  const rows = rent.data ?? []
  const selected = rows.find((row) => row.lease_id === leaseId)
  const outstanding = selected
    ? Math.max(
        0,
        Number(selected.expected_kes ?? 0) - Number(selected.paid_kes ?? 0)
      )
    : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            Record rent payment
          </DialogTitle>
          <DialogDescription>
            Choose the tenant for {period}. Partial payments are allowed and a
            receipt is generated automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 px-6 py-5">
          <FieldLabel htmlFor="payment-picker-lease" className={labelClass}>
            Tenant / unit
          </FieldLabel>
          <select
            id="payment-picker-lease"
            value={leaseId}
            onChange={(event) => setLeaseId(event.target.value)}
            className="h-11 rounded-xl border bg-background px-3.5 text-sm"
            disabled={rent.isPending}
          >
            <option value="">
              {rent.isPending ? "Loading tenants…" : "Select tenant"}
            </option>
            {rows.map((row) => (
              <option key={row.lease_id} value={row.lease_id}>
                {row.tenant_full_name ||
                  row.tenant_company_name ||
                  "Tenant"}{" "}
                — {row.property_alias} · {row.unit_label} (
                {formatCurrency(row.paid_kes)} of{" "}
                {formatCurrency(row.expected_kes ?? 0)})
              </option>
            ))}
          </select>
          {rent.isError ? (
            <p className="text-sm text-destructive">
              {getErrorMessage(rent.error, "Couldn't load active leases.")}
            </p>
          ) : null}
          {selected ? (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 text-sm">
              <span>
                Expected{" "}
                <strong>{formatCurrency(selected.expected_kes ?? 0)}</strong>
              </span>
              <span>
                Paid <strong>{formatCurrency(selected.paid_kes)}</strong>
              </span>
              <span>
                Outstanding <strong>{formatCurrency(outstanding)}</strong>
              </span>
            </div>
          ) : null}
        </div>
        <DialogFooter className="border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-xl px-5"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="h-10 rounded-xl px-5"
            disabled={!selected}
            onClick={() => {
              if (!selected) return
              const row = selected
              setLeaseId("")
              onPick(row)
            }}
          >
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
