export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

export interface AiChatResponse {
  success: boolean;
  reply?: string;
  message?: string;
}
