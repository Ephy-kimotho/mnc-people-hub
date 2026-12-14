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
import { useUtilityCharges } from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createUtilityCharge,
  deleteUtilityCharge,
  propertyKeys,
  updateUtilityCharge,
} from "@/lib/api/properties"
import { formatCurrency } from "@/lib/format"
import type { Tenant, UtilityCharge } from "@/lib/types"

const inputClass = "h-11 rounded-xl px-3.5"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

export function TenantUtilitiesTab({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient()
  const charges = useUtilityCharges(tenant.lease_id ?? undefined)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<UtilityCharge>()

  const remove = useMutation({
    mutationFn: (id: string) => deleteUtilityCharge(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success("Utility charge removed")
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't remove the charge.")),
  })

  if (!tenant.lease_id) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
        No lease on file — add a lease before recording utility charges.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Card className="gap-4 rounded-2xl p-5">
        <div>
          <h2 className="font-heading text-lg font-semibold">Utility accounts</h2>
          <p className="text-sm text-muted-foreground">
            {tenant.property_alias} · {tenant.unit_label}
          </p>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3">
          <Field label="Electricity provider" value={tenant.electricity_provider} />
          <Field label="Electricity account" value={tenant.electricity_account_number} />
          <Field label="Electricity meter" value={tenant.electricity_meter_number} />
          <Field label="Water provider" value={tenant.water_provider} />
          <Field label="Water account" value={tenant.water_account_number} />
          <Field label="Water meter" value={tenant.water_meter_number} />
        </dl>
        <p className="text-xs text-muted-foreground">
          Edit these on the tenant's lease.
        </p>
      </Card>

      <Card className="gap-0 rounded-2xl p-0">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="font-heading text-lg font-semibold">Utility charges</h2>
            <p className="text-sm text-muted-foreground">
              Record water and electricity charges for this unit.
            </p>
          </div>
          <Button
            size="sm"
            className="rounded-full"
            onClick={() => {
              setEditing(undefined)
              setOpen(true)
            }}
          >
            <PlusIcon />
            Add charge
          </Button>
        </div>
        {charges.isPending ? (
          <Skeleton className="m-4 h-20 rounded-xl" />
        ) : charges.isError ? (
          <p className="p-5 text-sm text-destructive">
            {getErrorMessage(charges.error, "Couldn't load utility charges.")}
          </p>
        ) : (charges.data ?? []).length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No utility charges recorded.
          </p>
        ) : (
          <ul className="divide-y">
            {(charges.data ?? []).map((charge) => (
              <li
                key={charge.charge_id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <div>
                  <p className="font-medium capitalize">
                    {charge.utility_type} · {charge.period_key}
                    {charge.paid ? (
                      <Badge variant="secondary" className="ml-2">
                        Paid
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="ml-2">
                        Unpaid
                      </Badge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(charge.amount_kes)}
                    {charge.previous_reading != null ||
                    charge.current_reading != null
                      ? ` · meter ${charge.previous_reading ?? "—"} → ${charge.current_reading ?? "—"}`
                      : ""}
                    {charge.notes ? ` · ${charge.notes}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setEditing(charge)
                      setOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-destructive"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(charge.charge_id)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {open ? (
        <UtilityChargeDialog
          leaseId={tenant.lease_id}
          charge={editing}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  )
}

function UtilityChargeDialog({
  leaseId,
  charge,
  onClose,
}: {
  leaseId: string
  charge?: UtilityCharge
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [type, setType] = useState(charge?.utility_type ?? "electricity")
  const [period, setPeriod] = useState(charge?.period_key ?? "")
  const [amount, setAmount] = useState(
    charge ? String(charge.amount_kes) : ""
  )
  const [previous, setPrevious] = useState(
    charge?.previous_reading != null ? String(charge.previous_reading) : ""
  )
  const [current, setCurrent] = useState(
    charge?.current_reading != null ? String(charge.current_reading) : ""
  )
  const [paid, setPaid] = useState(charge?.paid ?? false)
  const [notes, setNotes] = useState(charge?.notes ?? "")

  const mutation = useMutation({
    mutationFn: () => {
      const values = {
        utility_type: type,
        period_key: period,
        amount_kes: Number(amount),
        previous_reading: previous ? Number(previous) : undefined,
        current_reading: current ? Number(current) : undefined,
        paid,
        notes: notes || undefined,
      }
      return charge
        ? updateUtilityCharge(charge.charge_id, values)
        : createUtilityCharge({ lease_id: leaseId, ...values })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success(charge ? "Utility charge updated" : "Utility charge recorded")
      onClose()
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't save the charge.")),
  })

  const valid = period && Number(amount) >= 0

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            {charge ? "Edit utility charge" : "Add utility charge"}
          </DialogTitle>
          <DialogDescription>
            Water or electricity billed for a period.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (!valid) {
              toast.error("Enter a period and amount.")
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
            <div className="grid gap-2">
              <FieldLabel className={labelClass}>Utility</FieldLabel>
              <select
                value={type}
                onChange={(event) => setType(event.target.value)}
                className={inputClass}
              >
                <option value="electricity">Electricity</option>
                <option value="water">Water</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="util-period" className={labelClass}>
                Period
              </FieldLabel>
              <Input
                id="util-period"
                type="month"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="util-amount" className={labelClass}>
                Amount (KES)
              </FieldLabel>
              <Input
                id="util-amount"
                type="number"
                min="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="util-prev" className={labelClass}>
                Previous reading
              </FieldLabel>
              <Input
                id="util-prev"
                type="number"
                value={previous}
                onChange={(event) => setPrevious(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2">
              <FieldLabel htmlFor="util-curr" className={labelClass}>
                Current reading
              </FieldLabel>
              <Input
                id="util-curr"
                type="number"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                className={inputClass}
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-3 text-sm">
              <input
                type="checkbox"
                checked={paid}
                onChange={(event) => setPaid(event.target.checked)}
              />
              Paid
            </label>
            <div className="grid gap-2 sm:col-span-2">
              <FieldLabel htmlFor="util-notes" className={labelClass}>
                Notes
              </FieldLabel>
              <Textarea
                id="util-notes"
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
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  value,
}: {
  label: string
  value: string | null | undefined
}) {
  return (
    <div>
      <dt className="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium">{value || "—"}</dd>
    </div>
  )
}
