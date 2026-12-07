import type { Metadata } from "next"

import { WhatsAppInbox } from "@/components/whatsapp/whatsapp-inbox"

export const metadata: Metadata = { title: "WhatsApp Inbox" }

export default function WhatsAppPage() {
  return <WhatsAppInbox />
}
