"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useRentPayments } from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  fetchRentReceipt,
  fetchRentReceiptPdf,
  propertyKeys,
  updateRentPayment,
  voidRentPayment,
} from "@/lib/api/properties"
import { formatCurrency } from "@/lib/format"
import type { RentCollection, RentPayment } from "@/lib/types"

const inputClass = "h-10 rounded-xl px-3"

export function RentPaymentsDialog({
  open,
  onOpenChange,
  row,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  row?: RentCollection
}) {
  const queryClient = useQueryClient()
  const payments = useRentPayments(row?.lease_id, row?.period_key, open)
  const [editing, setEditing] = useState<RentPayment>()
  const [voiding, setVoiding] = useState<RentPayment>()
  const [reason, setReason] = useState("")

  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("mpesa")
  const [reference, setReference] = useState("")
  const [paidAt, setPaidAt] = useState("")
  const [notes, setNotes] = useState("")

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
    void queryClient.invalidateQueries({ queryKey: propertyKeys.rent(row?.period_key ?? "") })
  }

  const update = useMutation({
    mutationFn: () =>
      updateRentPayment(editing!.payment_id, {
        amount_kes: Number(amount),
        payment_method: method,
        payment_ref: reference || undefined,
        paid_at: paidAt || undefined,
        notes: notes || undefined,
      }),
    onSuccess: () => {
      refresh()
      setEditing(undefined)
      toast.success("Payment updated")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't update the payment.")),
  })

  const remove = useMutation({
    mutationFn: () => voidRentPayment(voiding!.payment_id, reason || "Voided by staff"),
    onSuccess: () => {
      refresh()
      setVoiding(undefined)
      setReason("")
      toast.success("Payment voided")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't void the payment.")),
  })

  async function downloadReceiptPdf(payment: RentPayment) {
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

  async function openReceipt(payment: RentPayment) {
    try {
      const blob = await fetchRentReceipt(payment.payment_id)
      const url = URL.createObjectURL(blob)
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't open the receipt."))
    }
  }

  function startEdit(payment: RentPayment) {
    setEditing(payment)
    setAmount(String(payment.amount_kes))
    setMethod(payment.payment_method || "mpesa")
    setReference(payment.payment_ref || "")
    setPaidAt(payment.paid_at.slice(0, 10))
    setNotes(payment.notes || "")
  }

  const expected = row?.expected_kes ?? 0
  const paid = row?.paid_kes ?? 0
  const outstanding = Math.max(0, expected - paid)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 p-0">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            Rent payments
          </DialogTitle>
          <DialogDescription>
            {row?.tenant_full_name || row?.tenant_company_name} ·{" "}
            {row?.property_alias} {row?.unit_label} · {row?.period_key}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid gap-2 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-3">
            <span>
              Expected <strong>{formatCurrency(expected)}</strong>
            </span>
            <span>
              Paid <strong>{formatCurrency(paid)}</strong>
            </span>
            <span>
              Outstanding <strong>{formatCurrency(outstanding)}</strong>
            </span>
          </div>

          {payments.isPending ? (
            <Skeleton className="h-24 rounded-xl" />
          ) : payments.isError ? (
            <p className="text-sm text-destructive">
              {getErrorMessage(payments.error, "Couldn't load payments.")}
            </p>
          ) : (payments.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No payments recorded for this period.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {(payments.data ?? []).map((payment) => (
                <li key={payment.payment_id} className="space-y-2 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {formatCurrency(payment.amount_kes)}
                        {payment.voided_at ? (
                          <Badge variant="destructive" className="ml-2">
                            Void
                          </Badge>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {payment.paid_at.slice(0, 10)} ·{" "}
                        {payment.payment_method || "—"} ·{" "}
                        {payment.payment_ref || "no reference"}
                      </p>
                      {payment.receipt_number ? (
                        <p className="text-xs text-muted-foreground">
                          Receipt {payment.receipt_number}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => openReceipt(payment)}
                      >
                        Receipt
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => downloadReceiptPdf(payment)}
                      >
                        PDF
                      </Button>
                      {!payment.voided_at ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full"
                            onClick={() => startEdit(payment)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="rounded-full text-destructive"
                            onClick={() => {
                              setVoiding(payment)
                              setReason("")
                            }}
                          >
                            Void
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {payment.void_reason ? (
                    <p className="text-xs text-destructive">
                      {payment.void_reason}
                    </p>
                  ) : null}

                  {editing?.payment_id === payment.payment_id ? (
                    <PaymentEditForm
                      amount={amount}
                      method={method}
                      reference={reference}
                      paidAt={paidAt}
                      notes={notes}
                      pending={update.isPending}
                      onAmount={setAmount}
                      onMethod={setMethod}
                      onReference={setReference}
                      onPaidAt={setPaidAt}
                      onNotes={setNotes}
                      onCancel={() => setEditing(undefined)}
                      onSave={() => update.mutate()}
                    />
                  ) : null}

                  {voiding?.payment_id === payment.payment_id ? (
                    <div className="space-y-2 rounded-xl border border-destructive/30 p-3">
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
                          onClick={() => setVoiding(undefined)}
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
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function PaymentEditForm({
  amount,
  method,
  reference,
  paidAt,
  notes,
  pending,
  onAmount,
  onMethod,
  onReference,
  onPaidAt,
  onNotes,
  onCancel,
  onSave,
}: {
  amount: string
  method: string
  reference: string
  paidAt: string
  notes: string
  pending: boolean
  onAmount: (value: string) => void
  onMethod: (value: string) => void
  onReference: (value: string) => void
  onPaidAt: (value: string) => void
  onNotes: (value: string) => void
  onCancel: () => void
  onSave: () => void
}) {
  return (
    <div className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-2">
      <div className="grid gap-1">
        <FieldLabel>Amount (KES)</FieldLabel>
        <Input
          type="number"
          min="1"
          value={amount}
          onChange={(event) => onAmount(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="grid gap-1">
        <FieldLabel>Method</FieldLabel>
        <select
          value={method}
          onChange={(event) => onMethod(event.target.value)}
          className={inputClass}
        >
          {["mpesa", "cash", "bank", "cheque"].map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <FieldLabel>Reference</FieldLabel>
        <Input
          value={reference}
          onChange={(event) => onReference(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="grid gap-1">
        <FieldLabel>Paid on</FieldLabel>
        <Input
          type="date"
          value={paidAt}
          onChange={(event) => onPaidAt(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="grid gap-1 sm:col-span-2">
        <FieldLabel>Notes</FieldLabel>
        <Textarea
          rows={2}
          value={notes}
          onChange={(event) => onNotes(event.target.value)}
        />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" disabled={pending} onClick={onSave}>
          {pending && <Loader2Icon className="animate-spin" />}
          Save
        </Button>
      </div>
    </div>
  )
}
