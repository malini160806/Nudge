import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncQueueRepository } from '../db/syncQueueRepository';
import { taskRepository } from '../db/taskRepository';
import { chatRepository } from '../db/chatRepository';
import { syncApi } from '../api/sync';
import { chatApi } from '../api/chat';
import { tasksApi } from '../api/tasks';
import { syncTaskNotifications } from '../notifications/scheduler';
import type { ChatRequest } from '@nudge/shared';

const LAST_SYNCED_KEY = 'nudge.lastSyncedAt';
const DEVICE_ID_KEY = 'nudge.deviceId';

async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

let syncing = false;

/** Flushes queued offline mutations, then pulls anything changed server-side since our last sync. */
export async function runSync() {
  if (syncing) return;
  syncing = true;

  try {
    const deviceId = await getDeviceId();
    const lastSyncedAt = await AsyncStorage.getItem(LAST_SYNCED_KEY);

    const pending = await syncQueueRepository.listPending();
    const taskOps = pending.filter((p) => p.entityType !== 'CHAT_MESSAGE');
    const chatOps = pending.filter((p) => p.entityType === 'CHAT_MESSAGE');

    if (taskOps.length > 0) {
      const { results } = await syncApi.push(
        taskOps.map((p) => ({
          id: p.entityId,
          entityType: p.entityType,
          operationType: p.operationType,
          entityId: p.entityId,
          payload: p.payload,
          idempotencyKey: p.idempotencyKey,
          clientTimestamp: p.clientTimestamp,
        })),
        deviceId,
        lastSyncedAt,
      );
      for (const result of results) {
        if (result.status === 'APPLIED' || result.status === 'SKIPPED') {
          await syncQueueRepository.remove(result.idempotencyKey);
        }
      }
    }

    // Queued offline chat messages go through /chat/messages (not /sync/push) so
    // the backend's extraction pipeline still processes them once connectivity returns.
    for (const op of chatOps) {
      try {
        const { userMessage, assistantMessages } = await chatApi.sendMessage(op.payload as unknown as ChatRequest);
        await chatRepository.upsert(userMessage);
        for (const msg of assistantMessages) {
          await chatRepository.upsert(msg);
          const taskId = (msg.metadata as { taskId?: string } | null)?.taskId;
          if (taskId) {
            try {
              const task = await tasksApi.get(taskId);
              await taskRepository.upsert(task);
              if (task.dueAt && task.status !== 'COMPLETED') await syncTaskNotifications(task);
            } catch {
              // Reconciled on the next pull instead.
            }
          }
        }
        await syncQueueRepository.remove(op.idempotencyKey);
      } catch {
        // Leave queued — retried on the next sync pass.
      }
    }

    const pulled = await syncApi.pull(lastSyncedAt);
    await taskRepository.upsertMany(pulled.tasks);
    for (const task of pulled.tasks) {
      if (task.status !== 'COMPLETED' && task.status !== 'CANCELLED') {
        await syncTaskNotifications(task);
      }
    }

    await AsyncStorage.setItem(LAST_SYNCED_KEY, pulled.serverTime);
  } finally {
    syncing = false;
  }
}

export { getDeviceId };
