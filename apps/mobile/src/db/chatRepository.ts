import { db } from './client';
import type { ChatMessageDto } from '../api/chat';

interface MessageRow {
  id: string;
  conversationId: string;
  role: string;
  type: string;
  content: string;
  metadataJson: string | null;
  clientMessageId: string | null;
  isEdited: number;
  isDeleted: number;
  createdAt: string;
  pending: number;
}

function rowToMessage(row: MessageRow): ChatMessageDto {
  return {
    id: row.id,
    conversationId: row.conversationId,
    userId: '',
    role: row.role as ChatMessageDto['role'],
    type: row.type as ChatMessageDto['type'],
    content: row.content,
    metadata: row.metadataJson ? JSON.parse(row.metadataJson) : null,
    clientMessageId: row.clientMessageId,
    replyToMessageId: null,
    isEdited: !!row.isEdited,
    isDeleted: !!row.isDeleted,
    createdAt: row.createdAt,
    updatedAt: row.createdAt,
  };
}

export const chatRepository = {
  async upsert(message: ChatMessageDto, pending = false) {
    await db.runAsync(
      `INSERT INTO chat_messages (id, conversationId, role, type, content, metadataJson, clientMessageId, isEdited, isDeleted, createdAt, pending)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET content=excluded.content, metadataJson=excluded.metadataJson, isEdited=excluded.isEdited,
        isDeleted=excluded.isDeleted, pending=excluded.pending`,
      [
        message.id,
        message.conversationId,
        message.role,
        message.type,
        message.content,
        message.metadata ? JSON.stringify(message.metadata) : null,
        message.clientMessageId,
        message.isEdited ? 1 : 0,
        message.isDeleted ? 1 : 0,
        message.createdAt,
        pending ? 1 : 0,
      ],
    );
  },

  async list(conversationId: string): Promise<ChatMessageDto[]> {
    const rows = await db.getAllAsync<MessageRow>(
      'SELECT * FROM chat_messages WHERE conversationId = ? AND isDeleted = 0 ORDER BY createdAt ASC',
      [conversationId],
    );
    return rows.map(rowToMessage);
  },

  async remove(id: string) {
    await db.runAsync('UPDATE chat_messages SET isDeleted = 1 WHERE id = ?', [id]);
  },
};
