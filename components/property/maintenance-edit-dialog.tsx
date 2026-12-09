"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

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
import { Textarea } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api/errors"
import { propertyKeys, updateMaintenance } from "@/lib/api/properties"
import type { MaintenanceInput } from "@/lib/schemas/property"
import type { Maintenance } from "@/lib/types"

const inputClass = "h-11 rounded-xl px-3.5"
const labelClass =
  "font-heading text-xs font-semibold tracking-wide text-iron uppercase"

export function MaintenanceEditDialog({
  record,
  open,
  onOpenChange,
  onSaved,
}: {
  record: Maintenance
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (record: Maintenance) => void
}) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState(record.status)
  const [priority, setPriority] = useState<MaintenanceInput["priority"]>(
    (record.priority as MaintenanceInput["priority"]) ?? "medium"
  )
  const [assignedTo, setAssignedTo] = useState(record.assigned_to ?? "")
  const [contractor, setContractor] = useState(record.contractor ?? "")
  const [cost, setCost] = useState(
    record.cost_kes != null ? String(record.cost_kes) : ""
  )
  const [notes, setNotes] = useState(record.resolution_notes ?? "")

  const mutation = useMutation({
    mutationFn: () =>
      updateMaintenance(record.maintenance_id, {
        status,
        priority,
        assigned_to: assignedTo.trim() || undefined,
        contractor: contractor.trim() || undefined,
        cost_kes: cost.trim() ? Number(cost) : undefined,
        resolution_notes: notes.trim() || undefined,
      }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all })
      toast.success("Maintenance record updated")
      onSaved?.(updated)
      onOpenChange(false)
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, "Couldn't update the record.")),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="gap-1 border-b px-6 py-5">
          <DialogTitle className="text-lg font-semibold">
            Update maintenance
          </DialogTitle>
          <DialogDescription>
            {record.reference} · {record.title}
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
            className="grid max-h-[70vh] gap-4 overflow-y-auto px-6 py-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-status" className={labelClass}>
                  Status
                </FieldLabel>
                <select
                  id="edit-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={inputClass}
                >
                  {["Open", "InProgress", "Resolved", "Closed", "Cancelled"].map(
                    (option) => (
                      <option key={option} value={option}>
                        {option === "InProgress" ? "In Progress" : option}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-priority" className={labelClass}>
                  Priority
                </FieldLabel>
                <select
                  id="edit-priority"
                  value={priority}
                  onChange={(event) =>
                    setPriority(
                      event.target.value as MaintenanceInput["priority"]
                    )
                  }
                  className={inputClass}
                >
                  {["low", "medium", "high", "urgent"].map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-assigned" className={labelClass}>
                  Assigned to
                </FieldLabel>
                <Input
                  id="edit-assigned"
                  value={assignedTo}
                  onChange={(event) => setAssignedTo(event.target.value)}
                  placeholder="Staff member"
                  className={inputClass}
                />
              </div>
              <div className="grid gap-2">
                <FieldLabel htmlFor="edit-contractor" className={labelClass}>
                  Contractor
                </FieldLabel>
                <Input
                  id="edit-contractor"
                  value={contractor}
                  onChange={(event) => setContractor(event.target.value)}
                  placeholder="Company or person"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <FieldLabel htmlFor="edit-cost" className={labelClass}>
                Cost (KES)
              </FieldLabel>
              <Input
                id="edit-cost"
                type="number"
                min="0"
                value={cost}
                onChange={(event) => setCost(event.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>

            <div className="grid gap-2">
              <FieldLabel htmlFor="edit-notes" className={labelClass}>
                Resolution notes
              </FieldLabel>
              <Textarea
                id="edit-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="What was done, parts used, follow-up…"
              />
            </div>
          </fieldset>

          <DialogFooter className="border-t px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-xl px-5"
              disabled={mutation.isPending}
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
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
