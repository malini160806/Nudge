import * as SQLite from 'expo-sqlite';

// Web builds resolve `client.web.ts` instead (Metro's platform extension
// resolution), which never imports expo-sqlite at all — see that file for why.
const db = SQLite.openDatabaseSync('nudge.db');

export async function initDatabase() {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      categoryId TEXT,
      categoryName TEXT,
      categoryColor TEXT,
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      status TEXT NOT NULL DEFAULT 'PENDING',
      startAt TEXT,
      dueAt TEXT,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      completedAt TEXT,
      estimatedDuration INTEGER,
      isPinned INTEGER NOT NULL DEFAULT 0,
      isOverdue INTEGER NOT NULL DEFAULT 0,
      remindersJson TEXT NOT NULL DEFAULT '[]',
      subtasksJson TEXT NOT NULL DEFAULT '[]',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      dirty INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_dueAt ON tasks(dueAt);

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      conversationId TEXT NOT NULL,
      role TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'TEXT',
      content TEXT NOT NULL,
      metadataJson TEXT,
      clientMessageId TEXT,
      quotedMessageId TEXT,
      quotedContent TEXT,
      isEdited INTEGER NOT NULL DEFAULT 0,
      isDeleted INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      pending INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_chat_conversation ON chat_messages(conversationId, createdAt);

    CREATE TABLE IF NOT EXISTS sync_queue (
      idempotencyKey TEXT PRIMARY KEY,
      entityType TEXT NOT NULL,
      operationType TEXT NOT NULL,
      entityId TEXT NOT NULL,
      payloadJson TEXT NOT NULL,
      clientTimestamp TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING'
    );

    CREATE TABLE IF NOT EXISTS kv_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Best-effort migration for installs whose chat_messages table predates these columns.
  for (const column of ['quotedMessageId TEXT', 'quotedContent TEXT']) {
    try {
      await db.execAsync(`ALTER TABLE chat_messages ADD COLUMN ${column}`);
    } catch {
      // Column already exists — ignore.
    }
  }
}

export { db };
