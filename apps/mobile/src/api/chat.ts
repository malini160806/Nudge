import { api } from './client';
import type { ChatRequest } from '@nudge/shared';

export interface ChatMessageDto {
  id: string;
  conversationId: string;
  userId: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  type: 'TEXT' | 'TASK_CARD' | 'TASK_LIST' | 'CLARIFICATION' | 'SUMMARY';
  content: string;
  metadata: Record<string, unknown> | null;
  clientMessageId: string | null;
  replyToMessageId: string | null;
  quotedMessageId: string | null;
  quotedContent: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDto {
  id: string;
  userId: string;
  title: string | null;
  lastMessageAt: string | null;
}

export const chatApi = {
  getConversation: () => api.get<ConversationDto>('/chat/conversation'),
  listMessages: (conversationId: string, cursor?: string, limit = 50) =>
    api.get<ChatMessageDto[]>(`/chat/conversations/${conversationId}/messages`, { cursor, limit }),
  sendMessage: (payload: ChatRequest) => api.post<{ userMessage: ChatMessageDto; assistantMessages: ChatMessageDto[] }>('/chat/messages', payload),
  editMessage: (id: string, content: string) => api.patch<ChatMessageDto>(`/chat/messages/${id}`, { content }),
  deleteMessage: (id: string) => api.delete<void>(`/chat/messages/${id}`),
};
