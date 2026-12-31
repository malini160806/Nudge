import { z } from 'zod';

/**
 * Contract between the Gemini extraction layer and the rest of the app.
 * Every AI response from the backend MUST validate against ExtractionResponseSchema
 * before any task mutation is executed. Never trust raw model output.
 */

export const AiIntentSchema = z.enum([
  'CREATE_TASK',
  'UPDATE_TASK',
  'DELETE_TASK',
  'COMPLETE_TASK',
  'RESCHEDULE_TASK',
  'SET_REMINDER',
  'REMOVE_REMINDER',
  'CREATE_RECURRING_TASK',
  'LIST_TASKS',
  'SEARCH_TASKS',
  'GET_SUMMARY',
  'GENERAL_CONVERSATION',
]);

export const TaskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const RecurrenceSchema = z
  .object({
    frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'HOURLY_INTERVAL', 'CUSTOM']),
    interval: z.number().int().positive().default(1),
    byWeekday: z.array(z.number().int().min(0).max(6)).optional(),
    byHour: z.array(z.number().int().min(0).max(23)).optional(),
    endDate: z.string().datetime().optional().nullable(),
    count: z.number().int().positive().optional().nullable(),
  })
  .nullable()
  .optional();

/**
 * One atomic task operation extracted from a user message.
 * A single message can yield multiple of these (e.g. three tasks in one sentence).
 */
export const ExtractedOperationSchema = z.object({
  intent: AiIntentSchema,
  title: z.string().min(1).max(200).nullable().optional(),
  description: z.string().max(2000).nullable().optional(),
  category: z.string().max(50).nullable().optional(),
  priority: TaskPrioritySchema.nullable().optional(),

  // ISO date (YYYY-MM-DD) and time (HH:mm, 24h) resolved against the user's timezone.
  // The AI/local layer must resolve these itself — never hand the model a hardcoded "today".
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  deadlineDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  deadlineTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),

  estimatedDurationMinutes: z.number().int().positive().nullable().optional(),
  reminderMinutesBefore: z.array(z.number().int().nonnegative()).max(10).default([]),
  recurrence: RecurrenceSchema,

  /** Free-text description of which existing task this refers to (for UPDATE/DELETE/COMPLETE/RESCHEDULE). */
  referencedTaskQuery: z.string().max(200).nullable().optional(),
  /** Resolved task id once the backend matches referencedTaskQuery against the user's tasks. */
  referencedTaskId: z.string().uuid().nullable().optional(),

  confidence: z.number().min(0).max(1),
});
export type ExtractedOperation = z.infer<typeof ExtractedOperationSchema>;

export const ClarificationSchema = z.object({
  question: z.string().min(1).max(300),
  options: z.array(z.string().min(1).max(100)).max(6).default([]),
  /** Index into operations[] this clarification blocks, if applicable. */
  relatedOperationIndex: z.number().int().nonnegative().nullable().optional(),
});

export const ExtractionResponseSchema = z.object({
  operations: z.array(ExtractedOperationSchema).max(10).default([]),
  needsClarification: z.boolean().default(false),
  clarification: ClarificationSchema.nullable().optional(),
  /** Natural-language reply to show in chat (used for GENERAL_CONVERSATION / GET_SUMMARY / errors). */
  assistantReply: z.string().max(2000).nullable().optional(),
});
export type ExtractionResponse = z.infer<typeof ExtractionResponseSchema>;

export const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  clientMessageId: z.string().uuid(),
  timezone: z.string().min(1),
  localIsoDateTime: z.string().datetime(),
  conversationId: z.string().uuid().optional(),
  /** Id of the message the user swiped to reply to, if any. */
  quotedMessageId: z.string().uuid().nullable().optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;
