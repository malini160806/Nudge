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
  quotedMessageId: string | null;
  quotedContent: string | null;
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
    quotedMessageId: row.quotedMessageId,
    quotedContent: row.quotedContent,
    isEdited: !!row.isEdited,
    isDeleted: !!row.isDeleted,
    createdAt: row.createdAt,
    updatedAt: row.createdAt,
  };
}

export const chatRepository = {
  /**
   * A message sent by this device is first written optimistically under its
   * `clientMessageId` (before the server has assigned a real id), then again
   * under the server's real id once the request succeeds. Without collapsing
   * those into one row, both would persist side by side as duplicates — the
   * same bug a retried/duplicated API response or a sync pull racing a local
   * send could also trigger. Stable-id dedup: whenever an incoming message
   * carries a `clientMessageId` different from its own `id`, drop any local
   * row still sitting under that `clientMessageId` before writing the real one.
   */
  async upsert(message: ChatMessageDto, pending = false) {
    if (message.clientMessageId && message.clientMessageId !== message.id) {
      await db.runAsync('DELETE FROM chat_messages WHERE id = ? AND id != ?', [message.clientMessageId, message.id]);
    }

    await db.runAsync(
      `INSERT INTO chat_messages (id, conversationId, role, type, content, metadataJson, clientMessageId, quotedMessageId, quotedContent, isEdited, isDeleted, createdAt, pending)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET content=excluded.content, metadataJson=excluded.metadataJson,
        quotedMessageId=excluded.quotedMessageId, quotedContent=excluded.quotedContent,
        isEdited=excluded.isEdited, isDeleted=excluded.isDeleted, pending=excluded.pending`,
      [
        message.id,
        message.conversationId,
        message.role,
        message.type,
        message.content,
        message.metadata ? JSON.stringify(message.metadata) : null,
        message.clientMessageId,
        message.quotedMessageId,
        message.quotedContent,
        message.isEdited ? 1 : 0,
        message.isDeleted ? 1 : 0,
        message.createdAt,
        pending ? 1 : 0,
      ],
    );
  },

  async upsertMany(messages: ChatMessageDto[]) {
    for (const message of messages) {
      await this.upsert(message);
    }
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

  /** Hard delete — for purely local, never-synced artifacts (e.g. an offline placeholder reply) rather than a server-known message. */
  async removeLocalOnly(id: string) {
    await db.runAsync('DELETE FROM chat_messages WHERE id = ?', [id]);
  },

  /** Wipes the local chat cache — used on logout so the next signed-in account never sees a previous account's messages. */
  async clear() {
    await db.runAsync('DELETE FROM chat_messages');
  },
};
