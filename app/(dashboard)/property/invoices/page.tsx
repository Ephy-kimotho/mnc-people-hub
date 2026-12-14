import type { Metadata } from "next"

import { InvoicesView } from "@/components/property/invoices-view"

export const metadata: Metadata = { title: "Invoices" }

export default function InvoicesPage() {
  return <InvoicesView />
}
