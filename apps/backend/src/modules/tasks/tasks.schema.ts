import { z } from 'zod';

export const TaskFilterSchema = z.object({
  view: z.enum(['all', 'today', 'tomorrow', 'upcoming', 'overdue', 'completed', 'high_priority', 'unscheduled']).optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  categoryId: z.string().uuid().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  search: z.string().max(200).optional(),
  pinned: z.coerce.boolean().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.coerce.number().int().positive().max(200).default(100),
  cursor: z.string().uuid().optional(),
});
export type TaskFilterDto = z.infer<typeof TaskFilterSchema>;

export const CompleteTaskSchema = z.object({
  completedAt: z.string().datetime().optional(),
});

export const SnoozeReminderSchema = z.object({
  minutes: z.union([z.literal(5), z.literal(10), z.literal(30)]),
});

export const AddSubtaskSchema = z.object({
  title: z.string().min(1).max(200),
});

export const UpdateSubtaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  isCompleted: z.boolean().optional(),
  position: z.number().int().optional(),
});
