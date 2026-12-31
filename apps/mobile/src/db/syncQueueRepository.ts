import { db } from './client';

export interface SyncQueueItem {
  idempotencyKey: string;
  entityType: 'TASK' | 'SUBTASK' | 'REMINDER' | 'CHAT_MESSAGE';
  operationType: 'CREATE' | 'UPDATE' | 'DELETE' | 'COMPLETE';
  entityId: string;
  payload: Record<string, unknown>;
  clientTimestamp: string;
}

export const syncQueueRepository = {
  async enqueue(item: SyncQueueItem) {
    await db.runAsync(
      `INSERT OR REPLACE INTO sync_queue (idempotencyKey, entityType, operationType, entityId, payloadJson, clientTimestamp, status)
       VALUES (?,?,?,?,?,?, 'PENDING')`,
      [item.idempotencyKey, item.entityType, item.operationType, item.entityId, JSON.stringify(item.payload), item.clientTimestamp],
    );
  },

  async listPending(): Promise<SyncQueueItem[]> {
    const rows = await db.getAllAsync<{
      idempotencyKey: string;
      entityType: string;
      operationType: string;
      entityId: string;
      payloadJson: string;
      clientTimestamp: string;
    }>("SELECT * FROM sync_queue WHERE status = 'PENDING' ORDER BY clientTimestamp ASC");

    return rows.map((r) => ({
      idempotencyKey: r.idempotencyKey,
      entityType: r.entityType as SyncQueueItem['entityType'],
      operationType: r.operationType as SyncQueueItem['operationType'],
      entityId: r.entityId,
      payload: JSON.parse(r.payloadJson),
      clientTimestamp: r.clientTimestamp,
    }));
  },

  async markApplied(idempotencyKey: string) {
    await db.runAsync("UPDATE sync_queue SET status = 'APPLIED' WHERE idempotencyKey = ?", [idempotencyKey]);
  },

  async remove(idempotencyKey: string) {
    await db.runAsync('DELETE FROM sync_queue WHERE idempotencyKey = ?', [idempotencyKey]);
  },

  /** Drops any queued-but-unsent operations — used on logout so they never get flushed under the next signed-in account. */
  async clear() {
    await db.runAsync('DELETE FROM sync_queue');
  },
};
