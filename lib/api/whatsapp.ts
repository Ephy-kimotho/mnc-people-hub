import { axiosInstance } from "@/lib/axios"
import type {
  WhatsAppConversation,
  WhatsAppMessage,
  WhatsAppTemplate,
} from "@/lib/types"

export const whatsappKeys = {
  all: ["whatsapp"] as const,
  conversations: ["whatsapp", "conversations"] as const,
  thread: (phone: string) => ["whatsapp", "thread", phone] as const,
  templates: ["whatsapp", "templates"] as const,
}

export async function fetchWhatsAppConversations() {
  const response = await axiosInstance.get<WhatsAppConversation[]>(
    "/whatsapp/conversations",
    { params: { limit: 100 } }
  )
  return response.data
}

export async function fetchWhatsAppThread(phone: string) {
  const response = await axiosInstance.get<WhatsAppMessage[]>(
    `/whatsapp/conversations/${encodeURIComponent(phone)}`
  )
  return response.data
}

export async function sendWhatsAppText(phone: string, message: string) {
  const response = await axiosInstance.post<{
    success: boolean
    message_id?: string
  }>(`/whatsapp/conversations/${encodeURIComponent(phone)}/send`, {
    message,
  })
  return response.data
}

export async function setWhatsAppAiPaused(phone: string, paused: boolean) {
  const action = paused ? "pause" : "resume"
  const response = await axiosInstance.post<{
    phone: string
    ai_paused: boolean
  }>(
    `/whatsapp/conversations/${encodeURIComponent(phone)}/${action}`
  )
  return response.data
}

export async function fetchWhatsAppTemplates() {
  const response = await axiosInstance.get<WhatsAppTemplate[]>(
    "/whatsapp/templates"
  )
  return response.data
}
