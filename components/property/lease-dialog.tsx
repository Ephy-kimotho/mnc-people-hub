"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2Icon, PaperclipIcon, UploadCloudIcon } from "lucide-react"
import { useRef, useState } from "react"
import toast from "react-hot-toast"
import { Controller, useForm } from "react-hook-form"
import type { z } from "zod"

import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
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
import {
  useBankAccounts,
  useProperties,
  useTenants,
  useUnits,
} from "@/hooks/use-properties"
import { getErrorMessage } from "@/lib/api/errors"
import {
  createLease,
  deleteLeaseDocument,
  fetchLeaseDocumentUrl,
  propertyKeys,
  updateLease,
  uploadLeaseDocument,
} from "@/lib/api/properties"
import { leaseSchema, type LeaseInput } from "@/lib/schemas/property"
import type { Lease } from "@/lib/types"

const inputClass = "h-11 rounded-xl px-3.5"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

const statuses = ["Draft", "Active", "Pending", "Expired", "Terminated"]

export function LeaseDialog({
  open,
  onOpenChange,
  lease,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lease?: Lease
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-0 overflow-x-hidden p-0">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            {lease ? "Edit lease" : "Draft lease"}
          </DialogTitle>
          <DialogDescription>
            {lease
              ? "Update the lease terms, rent and deposit."
              : "Select the tenant and unit, then enter lease terms."}
          </DialogDescription>
        </DialogHeader>
        <LeaseForm lease={lease} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function LeaseForm({ lease, onDone }: { lease?: Lease; onDone: () => void }) {
  const queryClient = useQueryClient()
  const properties = useProperties()
  const tenants = useTenants()
  const [status, setStatus] = useState(lease?.status ?? "Draft")
  const form = useForm<z.input<typeof leaseSchema>, unknown, LeaseInput>({
    resolver: zodResolver(leaseSchema),
    defaultValues: {
      property_id: lease?.property_id ?? "",
      unit_id: lease?.unit_id ?? "",
      tenant_id: lease?.tenant_id ?? "",
      start_date: lease?.start_date ?? "",
      end_date: lease?.end_date ?? "",
      monthly_rent_kes: lease?.monthly_rent_kes ?? undefined,
      monthly_rent_usd: lease?.monthly_rent_usd ?? undefined,
      deposit_kes: lease?.deposit_kes ?? 0,
      deposit_usd: lease?.deposit_usd ?? 0,
      deposit_target_months: lease?.deposit_target_months ?? 2,
      service_charge_kes: lease?.service_charge_kes ?? undefined,
      service_charge_account_id: lease?.service_charge_account_id ?? "",
      rent_routing_account_id: lease?.rent_routing_account_id ?? "",
      electricity_provider: lease?.electricity_provider ?? "",
      electricity_account_number: lease?.electricity_account_number ?? "",
      electricity_meter_number: lease?.electricity_meter_number ?? "",
      water_provider: lease?.water_provider ?? "",
      water_account_number: lease?.water_account_number ?? "",
      water_meter_number: lease?.water_meter_number ?? "",
      notes: lease?.notes ?? "",
    },
  })
  const propertyId = form.watch("property_id")
  const units = useUnits(propertyId)
  const bankAccounts = useBankAccounts(true)
  const serviceChargeAccounts = (bankAccounts.data ?? []).filter(
    (account) =>
      account.is_active ||
      account.account_id === lease?.service_charge_account_id
  )

  const [docName, setDocName] = useState<string | null>(
    lease?.has_document
      ? lease.document_name || "Attached lease document"
      : null
  )
  const docInput = useRef<HTMLInputElement>(null)

  const uploadDoc = useMutation({
    mutationFn: (file: File) => uploadLeaseDocument(lease!.lease_id, file),
    onSuccess: (_data, file) => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      setDocName(file.name)
      toast.success("Lease agreement uploaded")
    },
    onError: (error) =>
      toast.error(
        getErrorMessage(error, "Couldn't upload the lease agreement.")
      ),
  })

  const removeDoc = useMutation({
    mutationFn: () => deleteLeaseDocument(lease!.lease_id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      setDocName(null)
      toast.success("Lease agreement removed")
    },
    onError: (error) =>
      toast.error(
        getErrorMessage(error, "Couldn't remove the lease agreement.")
      ),
  })

  async function viewDoc() {
    if (!lease) return
    try {
      const { url } = await fetchLeaseDocumentUrl(lease.lease_id)
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't open the lease agreement."))
    }
  }

  function onPickDoc(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    if (!picked) return
    if (!["application/pdf", "image/jpeg", "image/png"].includes(picked.type)) {
      toast.error("Choose a PDF, JPEG or PNG file.")
      return
    }
    if (picked.size > 15 * 1024 * 1024) {
      toast.error("The file must be 15 MB or smaller.")
      return
    }
    uploadDoc.mutate(picked)
    event.target.value = ""
  }

  const mutation = useMutation({
    mutationFn: (values: LeaseInput) =>
      lease
        ? updateLease(lease.lease_id, {
            ...values,
            service_charge_kes: values.service_charge_kes ?? null,
            service_charge_account_id: values.service_charge_account_id ?? null,
            status,
          })
        : createLease({ ...values, status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success(`Lease ${lease ? "updated" : "drafted"}`)
      onDone()
    },
    onError: (error) =>
      toast.error(
        getErrorMessage(
          error,
          lease ? "Couldn't update this lease." : "Couldn't draft the lease."
        )
      ),
  })

  return (
    <form
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      noValidate
    >
      <fieldset
        disabled={mutation.isPending}
        className="grid max-h-[72vh] gap-4 overflow-x-hidden overflow-y-auto px-6 py-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-tenant" className={labelClass}>
              Tenant
            </FieldLabel>
            <select
              id="lease-tenant"
              className={inputClass}
              disabled={Boolean(lease)}
              {...form.register("tenant_id")}
            >
              <option value="">Select tenant</option>
              {(tenants.data ?? []).map((tenant) => (
                <option key={tenant.tenant_id} value={tenant.tenant_id}>
                  {tenant.full_name || tenant.company_name || "Tenant"}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-property" className={labelClass}>
              Property
            </FieldLabel>
            <select
              id="lease-property"
              className={inputClass}
              disabled={Boolean(lease)}
              {...form.register("property_id")}
            >
              <option value="">Select property</option>
              {(properties.data ?? []).map((property) => (
                <option key={property.property_id} value={property.property_id}>
                  {property.alias}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-unit" className={labelClass}>
              Unit
            </FieldLabel>
            <select
              id="lease-unit"
              className={inputClass}
              disabled={Boolean(lease) || !propertyId || units.isPending}
              {...form.register("unit_id")}
            >
              <option value="">
                {propertyId ? "Select unit" : "Select property first"}
              </option>
              {(units.data ?? [])
                .filter((unit) => lease || unit.status === "Vacant")
                .map((unit) => (
                  <option key={unit.unit_id} value={unit.unit_id}>
                    {unit.label}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid gap-2">
            <FieldLabel className={labelClass}>Start date</FieldLabel>
            <Controller
              control={form.control}
              name="start_date"
              render={({ field }) => (
                <DatePicker
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder="mm/dd/yyyy"
                  className={inputClass}
                />
              )}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel className={labelClass}>End date</FieldLabel>
            <Controller
              control={form.control}
              name="end_date"
              render={({ field }) => (
                <DatePicker
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder="mm/dd/yyyy"
                  className={inputClass}
                />
              )}
            />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-rent-kes" className={labelClass}>
              Rent (KES)
            </FieldLabel>
            <Input
              id="lease-rent-kes"
              type="number"
              min="0"
              className={inputClass}
              {...form.register("monthly_rent_kes")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-rent-usd" className={labelClass}>
              Rent (USD)
            </FieldLabel>
            <Input
              id="lease-rent-usd"
              type="number"
              min="0"
              className={inputClass}
              {...form.register("monthly_rent_usd")}
            />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-deposit-kes" className={labelClass}>
              Deposit (KES)
            </FieldLabel>
            <Input
              id="lease-deposit-kes"
              type="number"
              min="0"
              className={inputClass}
              {...form.register("deposit_kes")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-deposit-usd" className={labelClass}>
              Deposit (USD)
            </FieldLabel>
            <Input
              id="lease-deposit-usd"
              type="number"
              min="0"
              className={inputClass}
              {...form.register("deposit_usd")}
            />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-status" className={labelClass}>
              Status
            </FieldLabel>
            <select
              id="lease-status"
              className={inputClass}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {statuses.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-service-charge" className={labelClass}>
              Monthly service charge (KES)
            </FieldLabel>
            <Input
              id="lease-service-charge"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              className={inputClass}
              {...form.register("service_charge_kes")}
            />
            <p className="text-xs text-muted-foreground">
              Recurring monthly charge. Leave blank or 0 if none applies.
            </p>
          </div>
          <div className="grid gap-2">
            <FieldLabel
              htmlFor="lease-service-charge-account"
              className={labelClass}
            >
              Service charge account
            </FieldLabel>
            <select
              id="lease-service-charge-account"
              className={inputClass}
              {...form.register("service_charge_account_id")}
            >
              <option value="">No account selected</option>
              {serviceChargeAccounts.map((account) => (
                <option key={account.account_id} value={account.account_id}>
                  {account.bank_name} — {account.account_name}
                  {account.account_number ? ` · ${account.account_number}` : ""}
                  {account.is_active ? "" : " (archived)"}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              {serviceChargeAccounts.length === 0
                ? "No bank accounts yet — add one under Property → Banking."
                : "Where this tenant's monthly service charge is routed."}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-elec-provider" className={labelClass}>
              Electricity provider
            </FieldLabel>
            <Input id="lease-elec-provider" className={inputClass} placeholder="KPLC" {...form.register("electricity_provider")} />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-elec-account" className={labelClass}>
              Electricity account no.
            </FieldLabel>
            <Input id="lease-elec-account" className={inputClass} {...form.register("electricity_account_number")} />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-elec-meter" className={labelClass}>
              Electricity meter no.
            </FieldLabel>
            <Input id="lease-elec-meter" className={inputClass} {...form.register("electricity_meter_number")} />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-water-provider" className={labelClass}>
              Water provider
            </FieldLabel>
            <Input id="lease-water-provider" className={inputClass} placeholder="Nairobi Water" {...form.register("water_provider")} />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-water-account" className={labelClass}>
              Water account no.
            </FieldLabel>
            <Input id="lease-water-account" className={inputClass} {...form.register("water_account_number")} />
          </div>
          <div className="grid gap-2">
            <FieldLabel htmlFor="lease-water-meter" className={labelClass}>
              Water meter no.
            </FieldLabel>
            <Input id="lease-water-meter" className={inputClass} {...form.register("water_meter_number")} />
          </div>
        </div>

        <div className="grid gap-2">
          <FieldLabel htmlFor="lease-notes" className={labelClass}>
            Notes
          </FieldLabel>
          <Input
            id="lease-notes"
            className={inputClass}
            {...form.register("notes")}
          />
        </div>

        {lease ? (
          <div className="rounded-xl border px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium">Lease agreement</p>
                <p className="truncate text-xs text-muted-foreground">
                  {docName ?? "No document attached"}
                </p>
              </div>
              {docName ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 shrink-0 rounded-full px-3"
                  onClick={viewDoc}
                >
                  <PaperclipIcon />
                  View
                </Button>
              ) : null}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full px-3"
                disabled={uploadDoc.isPending}
                onClick={() => docInput.current?.click()}
              >
                {uploadDoc.isPending ? (
                  <Loader2Icon className="animate-spin" />
                ) : (
                  <UploadCloudIcon />
                )}
                {docName ? "Replace" : "Upload"}
              </Button>
              {docName ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-full px-3 text-destructive"
                  disabled={removeDoc.isPending}
                  onClick={() => removeDoc.mutate()}
                >
                  {removeDoc.isPending ? (
                    <Loader2Icon className="animate-spin" />
                  ) : null}
                  Remove
                </Button>
              ) : null}
            </div>
            <input
              ref={docInput}
              type="file"
              accept=".pdf,image/jpeg,image/png"
              className="hidden"
              onChange={onPickDoc}
            />
          </div>
        ) : null}
      </fieldset>

      <DialogFooter className="border-t px-6 py-4">
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-xl px-5"
          onClick={onDone}
          disabled={mutation.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="h-10 rounded-xl bg-emerald-800 px-5 text-white hover:bg-emerald-900"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <Loader2Icon className="animate-spin" />}
          Save lease
        </Button>
      </DialogFooter>
    </form>
  )
}
