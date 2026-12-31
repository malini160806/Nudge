import { db } from './client';

/** Small key/value store for sync bookkeeping (backfill progress flags, resume cursors, etc). */
export const kvMetaRepository = {
  async get(key: string): Promise<string | null> {
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv_meta WHERE key = ?', [key]);
    return row?.value ?? null;
  },

  async set(key: string, value: string) {
    await db.runAsync('INSERT INTO kv_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
  },

  async remove(key: string) {
    await db.runAsync('DELETE FROM kv_meta WHERE key = ?', [key]);
  },

  async clear() {
    await db.runAsync('DELETE FROM kv_meta');
  },
};
