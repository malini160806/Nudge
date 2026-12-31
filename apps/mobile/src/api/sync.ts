import { api } from './client';
import type { TaskDto } from '@nudge/shared';
import type { ChatMessageDto } from './chat';

export interface SyncPushOperation {
  id: string;
  entityType: 'TASK' | 'SUBTASK' | 'REMINDER' | 'CHAT_MESSAGE';
  operationType: 'CREATE' | 'UPDATE' | 'DELETE' | 'COMPLETE';
  entityId: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  clientTimestamp: string;
}

export const syncApi = {
  push: (operations: SyncPushOperation[], deviceId: string, lastSyncedAt: string | null) =>
    api.post<{ results: Array<{ idempotencyKey: string; status: string; error?: string }>; serverTime: string }>('/sync/push', {
      operations,
      deviceId,
      lastSyncedAt,
    }),
  pull: (since: string | null) =>
    api.get<{ tasks: TaskDto[]; categories: unknown[]; chatMessages: ChatMessageDto[]; serverTime: string }>('/sync/pull', { since: since ?? undefined }),
};
