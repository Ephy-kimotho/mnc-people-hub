"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2Icon, PlusIcon } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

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
import { useDepositTransactions } from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createDepositTransaction,
  propertyKeys,
  voidDepositTransaction,
} from "@/lib/api/properties"
import { formatCurrency, formatDate } from "@/lib/format"
import type { DepositTransaction } from "@/lib/types"

const inputClass = "h-11 rounded-xl px-3.5"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

export function DepositLedger({ leaseId }: { leaseId: string }) {
  const queryClient = useQueryClient()
  const transactions = useDepositTransactions(leaseId)
  const [open, setOpen] = useState(false)
  const [voiding, setVoiding] = useState<DepositTransaction>()
  const [reason, setReason] = useState("")

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
    void queryClient.invalidateQueries({
      queryKey: propertyKeys.depositTransactions(leaseId),
    })
  }

  const remove = useMutation({
    mutationFn: () => voidDepositTransaction(voiding!.transaction_id, reason || "Voided by staff"),
    onSuccess: () => {
      refresh()
      setVoiding(undefined)
      setReason("")
      toast.success("Deposit transaction voided")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't void the transaction.")),
  })

  return (
    <Card className="gap-0 rounded-2xl p-0">
      <div className="flex items-center justify-between gap-3 border-b px-6 py-4">
        <div>
          <h3 className="font-heading text-base font-semibold">Deposit history</h3>
          <p className="text-xs text-muted-foreground">
            Top-ups, refunds and adjustments to the deposit held.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => setOpen(true)}
        >
          <PlusIcon />
          Add transaction
        </Button>
      </div>

      {transactions.isPending ? (
        <Skeleton className="m-4 h-16 rounded-xl" />
      ) : transactions.isError ? (
        <p className="p-5 text-sm text-destructive">
          {getErrorMessage(transactions.error, "Couldn't load deposit history.")}
        </p>
      ) : (transactions.data ?? []).length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">
          No deposit transactions recorded.
        </p>
      ) : (
        <ul className="divide-y">
          {(transactions.data ?? []).map((tx) => (
            <li
              key={tx.transaction_id}
              className="flex flex-wrap items-center justify-between gap-3 px-6 py-3"
            >
              <div>
                <p className="text-sm font-medium capitalize">
                  {tx.transaction_type}
                  {tx.voided_at ? (
                    <Badge variant="destructive" className="ml-2">
                      Void
                    </Badge>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(tx.transaction_date)}
                  {tx.reference ? ` · ${tx.reference}` : ""}
                  {tx.notes ? ` · ${tx.notes}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">
                  {tx.amount_kes
                    ? formatCurrency(tx.amount_kes)
                    : formatCurrency(tx.amount_usd, "USD")}
                </span>
                {!tx.voided_at ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-destructive"
                    onClick={() => {
                      setVoiding(tx)
                      setReason("")
                    }}
                  >
                    Void
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {voiding ? (
        <div className="space-y-2 border-t p-5">
          <FieldLabel>Reason for voiding</FieldLabel>
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Entered in error, refunded separately…"
            className={inputClass}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setVoiding(undefined)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              {remove.isPending && <Loader2Icon className="animate-spin" />}
              Void transaction
            </Button>
          </div>
        </div>
      ) : null}

      <AddDepositTransaction
        leaseId={leaseId}
        open={open}
        onOpenChange={setOpen}
        onSaved={refresh}
      />
    </Card>
  )
}

function AddDepositTransaction({
  leaseId,
  open,
  onOpenChange,
  onSaved,
}: {
  leaseId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [type, setType] = useState("topup")
  const [amountKes, setAmountKes] = useState("")
  const [amountUsd, setAmountUsd] = useState("")
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [reference, setReference] = useState("")
  const [notes, setNotes] = useState("")

  const mutation = useMutation({
    mutationFn: () =>
      createDepositTransaction(leaseId, {
        transaction_type: type,
        amount_kes: Number(amountKes) || 0,
        amount_usd: Number(amountUsd) || 0,
        transaction_date: date || undefined,
        reference: reference || undefined,
        notes: notes || undefined,
      }),
    onSuccess: () => {
      onSaved()
      toast.success("Deposit transaction recorded")
      setAmountKes("")
      setAmountUsd("")
      setReference("")
      setNotes("")
      onOpenChange(false)
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't record the transaction.")),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            Deposit transaction
          </DialogTitle>
          <DialogDescription>
            Top-ups, refunds and adjustments update the deposit held on the lease.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            mutation.mutate()
          }}
          noValidate
        >
          <fieldset
            disabled={mutation.isPending}
            className="grid gap-4 px-6 py-5 sm:grid-cols-2"
          >
            <div className="grid gap-2">
              <FieldLabel className={labelClass}>Type</FieldLabel>
              <select
                value={type}
                onChange={(event) => setType(event.target.value)}
                className={inputClass}
              >
                <option value="topup">Top-up</option>
                <option value="refund">Refund</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="dep-date" className={labelClass}>
                Date
              </FieldLabel>
              <Input
                id="dep-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="dep-kes" className={labelClass}>
                Amount KES
              </FieldLabel>
              <Input
                id="dep-kes"
                type="number"
                value={amountKes}
                onChange={(event) => setAmountKes(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="dep-usd" className={labelClass}>
                Amount USD
              </FieldLabel>
              <Input
                id="dep-usd"
                type="number"
                value={amountUsd}
                onChange={(event) => setAmountUsd(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <FieldLabel htmlFor="dep-ref" className={labelClass}>
                Reference
              </FieldLabel>
              <Input
                id="dep-ref"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <FieldLabel htmlFor="dep-notes" className={labelClass}>
                Notes
              </FieldLabel>
              <Textarea
                id="dep-notes"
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
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-10 rounded-xl px-5"
              disabled={mutation.isPending}
            >
              {mutation.isPending && <Loader2Icon className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
