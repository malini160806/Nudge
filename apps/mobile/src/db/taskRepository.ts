import { db } from './client';
import type { TaskDto } from '@nudge/shared';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  priority: string;
  status: string;
  startAt: string | null;
  dueAt: string | null;
  timezone: string;
  completedAt: string | null;
  estimatedDuration: number | null;
  isPinned: number;
  isOverdue: number;
  remindersJson: string;
  subtasksJson: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

function rowToTask(row: TaskRow): TaskDto {
  return {
    id: row.id,
    userId: '',
    title: row.title,
    description: row.description,
    categoryId: row.categoryId,
    category: row.categoryId ? { id: row.categoryId, name: row.categoryName ?? '', color: row.categoryColor } : null,
    priority: row.priority as TaskDto['priority'],
    status: row.status as TaskDto['status'],
    startAt: row.startAt,
    dueAt: row.dueAt,
    timezone: row.timezone,
    completedAt: row.completedAt,
    estimatedDuration: row.estimatedDuration,
    sourceMessageId: null,
    recurrenceRuleId: null,
    isPinned: !!row.isPinned,
    isOverdue: !!row.isOverdue,
    reminders: JSON.parse(row.remindersJson),
    subtasks: JSON.parse(row.subtasksJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export const taskRepository = {
  async upsertMany(tasks: TaskDto[]) {
    for (const task of tasks) {
      await this.upsert(task);
    }
  },

  async upsert(task: TaskDto) {
    await db.runAsync(
      `INSERT INTO tasks (id, title, description, categoryId, categoryName, categoryColor, priority, status, startAt, dueAt, timezone,
        completedAt, estimatedDuration, isPinned, isOverdue, remindersJson, subtasksJson, createdAt, updatedAt, deletedAt, dirty)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)
       ON CONFLICT(id) DO UPDATE SET
        title=excluded.title, description=excluded.description, categoryId=excluded.categoryId, categoryName=excluded.categoryName,
        categoryColor=excluded.categoryColor, priority=excluded.priority, status=excluded.status, startAt=excluded.startAt,
        dueAt=excluded.dueAt, timezone=excluded.timezone, completedAt=excluded.completedAt, estimatedDuration=excluded.estimatedDuration,
        isPinned=excluded.isPinned, isOverdue=excluded.isOverdue, remindersJson=excluded.remindersJson, subtasksJson=excluded.subtasksJson,
        updatedAt=excluded.updatedAt, deletedAt=excluded.deletedAt, dirty=0`,
      [
        task.id,
        task.title,
        task.description,
        task.categoryId,
        task.category?.name ?? null,
        task.category?.color ?? null,
        task.priority,
        task.status,
        task.startAt,
        task.dueAt,
        task.timezone,
        task.completedAt,
        task.estimatedDuration,
        task.isPinned ? 1 : 0,
        task.isOverdue ? 1 : 0,
        JSON.stringify(task.reminders ?? []),
        JSON.stringify(task.subtasks ?? []),
        task.createdAt,
        task.updatedAt,
        null,
      ],
    );
  },

  async remove(id: string) {
    await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
  },

  async list(): Promise<TaskDto[]> {
    const rows = await db.getAllAsync<TaskRow>('SELECT * FROM tasks WHERE deletedAt IS NULL ORDER BY isPinned DESC, dueAt ASC');
    return rows.map(rowToTask);
  },

  async get(id: string): Promise<TaskDto | null> {
    const row = await db.getFirstAsync<TaskRow>('SELECT * FROM tasks WHERE id = ?', [id]);
    return row ? rowToTask(row) : null;
  },

  async clear() {
    await db.runAsync('DELETE FROM tasks');
  },
};
