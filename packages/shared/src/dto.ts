import { z } from 'zod';
import { TaskPrioritySchema } from './ai-schema.js';

export const TaskStatusSchema = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);

export const CreateTaskDtoSchema = z.object({
  /** Client-generated UUID, so an offline-created task keeps the same id after it syncs to the server. */
  id: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  categoryName: z.string().max(50).nullable().optional(),
  priority: TaskPrioritySchema.default('MEDIUM'),
  startAt: z.string().datetime().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  timezone: z.string(),
  estimatedDuration: z.number().int().positive().nullable().optional(),
  reminderMinutesBefore: z.array(z.number().int().nonnegative()).default([30, 10, 0]),
  recurrenceRule: z
    .object({
      frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'HOURLY_INTERVAL', 'CUSTOM']),
      interval: z.number().int().positive().default(1),
      byWeekday: z.array(z.number().int().min(0).max(6)).optional(),
      byHour: z.array(z.number().int().min(0).max(23)).optional(),
      endDate: z.string().datetime().nullable().optional(),
      count: z.number().int().positive().nullable().optional(),
    })
    .nullable()
    .optional(),
  sourceMessageId: z.string().uuid().nullable().optional(),
  /** Client-generated (or server-derived, e.g. `${clientMessageId}:${opIndex}`) key so retried requests never create duplicate tasks. */
  idempotencyKey: z.string().min(1).max(200),
});
export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;

export const UpdateTaskDtoSchema = CreateTaskDtoSchema.partial().extend({
  status: TaskStatusSchema.optional(),
});
export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;

export interface TaskDto {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  categoryId: string | null;
  category?: { id: string; name: string; color: string | null } | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startAt: string | null;
  dueAt: string | null;
  timezone: string;
  completedAt: string | null;
  estimatedDuration: number | null;
  sourceMessageId: string | null;
  recurrenceRuleId: string | null;
  isPinned: boolean;
  isOverdue: boolean;
  reminders: ReminderDto[];
  subtasks: SubtaskDto[];
  createdAt: string;
  updatedAt: string;
}

export interface SubtaskDto {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  position: number;
}

export interface ReminderDto {
  id: string;
  taskId: string;
  remindAt: string;
  minutesBeforeDue: number | null;
  status: 'SCHEDULED' | 'SENT' | 'CANCELLED' | 'SNOOZED';
  notificationId: string | null;
}

export const SyncPushSchema = z.object({
  operations: z.array(
    z.object({
      id: z.string().uuid(),
      entityType: z.enum(['TASK', 'SUBTASK', 'REMINDER', 'CHAT_MESSAGE']),
      operationType: z.enum(['CREATE', 'UPDATE', 'DELETE', 'COMPLETE']),
      entityId: z.string().uuid(),
      payload: z.record(z.string(), z.unknown()),
      idempotencyKey: z.string().uuid(),
      clientTimestamp: z.string().datetime(),
    }),
  ),
  deviceId: z.string(),
  lastSyncedAt: z.string().datetime().nullable(),
});
export type SyncPushRequest = z.infer<typeof SyncPushSchema>;
