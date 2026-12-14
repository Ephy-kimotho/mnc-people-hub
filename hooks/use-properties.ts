import { keepPreviousData, useQuery } from "@tanstack/react-query"

import {
  fetchAllRentPayments,
  fetchAllUnits,
  fetchBankAccounts,
  fetchContacts,
  fetchDepositTopups,
  fetchInsurance,
  fetchLeases,
  fetchMaintenance,
  fetchMaintenanceSummary,
  fetchNeedsAttention,
  fetchOwners,
  fetchProperties,
  fetchProperty,
  fetchPropertyDashboard,
  fetchPropertyDocuments,
  fetchPropertyPayments,
  fetchReminders,
  fetchRentCollection,
  fetchRentPayments,
  fetchTenant,
  fetchTenantDocuments,
  fetchTenants,
  fetchTenantVehicles,
  fetchUsdKesRate,
  fetchUnits,
  fetchUtilityCharges,
  fetchInvoices,
  fetchDepositTransactions,
  propertyKeys,
} from "@/lib/api/properties"

export function useFxRate() {
  return useQuery({
    queryKey: ["property", "fx"],
    queryFn: fetchUsdKesRate,
    staleTime: 60 * 60 * 1000,
  })
}

export function usePropertyDashboard() {
  return useQuery({
    queryKey: propertyKeys.dashboard(),
    queryFn: fetchPropertyDashboard,
    staleTime: 0,
  })
}

export function useProperties({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: propertyKeys.properties(),
    queryFn: fetchProperties,
    enabled,
  })
}

export function useProperty(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.property(propertyId),
    queryFn: () => fetchProperty(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function usePropertyDocuments(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.documents(propertyId),
    queryFn: () => fetchPropertyDocuments(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function useInsurance(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.insurance(propertyId),
    queryFn: () => fetchInsurance(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function useOwners(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.owners(propertyId),
    queryFn: () => fetchOwners(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function useContacts(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.contacts(propertyId),
    queryFn: () => fetchContacts(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function usePropertyPayments(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.payments(propertyId),
    queryFn: () => fetchPropertyPayments(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function useUnits(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.units(propertyId),
    queryFn: () => fetchUnits(propertyId),
    enabled: Boolean(propertyId),
  })
}

export function useAllUnits() {
  return useQuery({
    queryKey: propertyKeys.allUnits(),
    queryFn: fetchAllUnits,
  })
}

export function useTenants(
  propertyId?: string,
  { enabled = true }: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: propertyKeys.tenants(propertyId),
    queryFn: () => fetchTenants(propertyId),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useTenant(tenantId: string) {
  return useQuery({
    queryKey: propertyKeys.tenant(tenantId),
    queryFn: () => fetchTenant(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useTenantDocuments(tenantId: string) {
  return useQuery({
    queryKey: propertyKeys.tenantDocuments(tenantId),
    queryFn: () => fetchTenantDocuments(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useTenantVehicles(tenantId: string) {
  return useQuery({
    queryKey: propertyKeys.tenantVehicles(tenantId),
    queryFn: () => fetchTenantVehicles(tenantId),
    enabled: Boolean(tenantId),
  })
}

export function useLeases(
  filters: { property_id?: string; status?: string },
  { enabled = true }: { enabled?: boolean } = {}
) {
  return useQuery({
    queryKey: propertyKeys.leases(filters),
    queryFn: () => fetchLeases(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useBankAccounts(includeInactive = false) {
  return useQuery({
    queryKey: propertyKeys.banks(includeInactive),
    queryFn: () => fetchBankAccounts(includeInactive),
  })
}

export function useRentCollection(periodKey: string) {
  return useQuery({
    queryKey: propertyKeys.rent(periodKey),
    queryFn: () => fetchRentCollection(periodKey),
    enabled: /^\d{4}-\d{2}$/.test(periodKey),
  })
}

export function useRentPayments(
  leaseId?: string,
  periodKey?: string,
  enabled = true
) {
  return useQuery({
    queryKey: propertyKeys.rentPayments(leaseId ?? "", periodKey ?? ""),
    queryFn: () => fetchRentPayments(leaseId!, periodKey!),
    enabled: Boolean(enabled && leaseId && periodKey),
  })
}

export function useAllRentPayments(periodKey?: string) {
  return useQuery({
    queryKey: propertyKeys.allRentPayments(periodKey),
    queryFn: () => fetchAllRentPayments(periodKey),
    placeholderData: keepPreviousData,
  })
}

export function useDepositTransactions(leaseId?: string) {
  return useQuery({
    queryKey: propertyKeys.depositTransactions(leaseId ?? ""),
    queryFn: () => fetchDepositTransactions(leaseId!),
    enabled: Boolean(leaseId),
  })
}

export function useInvoices(filters: Record<string, string | undefined> = {}) {
  return useQuery({
    queryKey: propertyKeys.invoices(filters),
    queryFn: () => fetchInvoices(filters),
    placeholderData: keepPreviousData,
  })
}

export function useUtilityCharges(leaseId?: string) {
  return useQuery({
    queryKey: propertyKeys.utilityCharges(leaseId ?? ""),
    queryFn: () => fetchUtilityCharges(leaseId!),
    enabled: Boolean(leaseId),
  })
}

export function useDepositTopups() {
  return useQuery({
    queryKey: propertyKeys.depositTopups(),
    queryFn: fetchDepositTopups,
  })
}

export function useNeedsAttention() {
  return useQuery({
    queryKey: propertyKeys.needsAttention(),
    queryFn: fetchNeedsAttention,
  })
}

export function useReminders(filters: {
  property_id?: string
  completed?: boolean
}) {
  return useQuery({
    queryKey: propertyKeys.reminders(filters),
    queryFn: () => fetchReminders(filters),
  })
}

export function useMaintenance(filters: Record<string, string | undefined>) {
  return useQuery({
    queryKey: propertyKeys.maintenance(filters),
    queryFn: () => fetchMaintenance(filters),
    placeholderData: keepPreviousData,
  })
}

export function useMaintenanceSummary(propertyId?: string) {
  return useQuery({
    queryKey: propertyKeys.maintenanceSummary(propertyId),
    queryFn: () => fetchMaintenanceSummary(propertyId),
    staleTime: 0,
  })
}
