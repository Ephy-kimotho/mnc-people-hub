import { useQuery } from "@tanstack/react-query"

import {
  fetchWhatsAppConversations,
  fetchWhatsAppThread,
  whatsappKeys,
} from "@/lib/api/whatsapp"

export function useWhatsAppConversations() {
  return useQuery({
    queryKey: whatsappKeys.conversations,
    queryFn: fetchWhatsAppConversations,
    refetchInterval: 5000,
  })
}

export function useWhatsAppThread(phone?: string) {
  return useQuery({
    queryKey: whatsappKeys.thread(phone ?? ""),
    queryFn: () => fetchWhatsAppThread(phone!),
    enabled: Boolean(phone),
    refetchInterval: 5000,
  })
}
