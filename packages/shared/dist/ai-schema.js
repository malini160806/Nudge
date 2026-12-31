"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatRequestSchema = exports.ExtractionResponseSchema = exports.ClarificationSchema = exports.ExtractedOperationSchema = exports.RecurrenceSchema = exports.TaskPrioritySchema = exports.AiIntentSchema = void 0;
const zod_1 = require("zod");
/**
 * Contract between the Gemini extraction layer and the rest of the app.
 * Every AI response from the backend MUST validate against ExtractionResponseSchema
 * before any task mutation is executed. Never trust raw model output.
 */
exports.AiIntentSchema = zod_1.z.enum([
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
exports.TaskPrioritySchema = zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
exports.RecurrenceSchema = zod_1.z
    .object({
    frequency: zod_1.z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'HOURLY_INTERVAL', 'CUSTOM']),
    interval: zod_1.z.number().int().positive().default(1),
    byWeekday: zod_1.z.array(zod_1.z.number().int().min(0).max(6)).optional(),
    byHour: zod_1.z.array(zod_1.z.number().int().min(0).max(23)).optional(),
    endDate: zod_1.z.string().datetime().optional().nullable(),
    count: zod_1.z.number().int().positive().optional().nullable(),
})
    .nullable()
    .optional();
/**
 * One atomic task operation extracted from a user message.
 * A single message can yield multiple of these (e.g. three tasks in one sentence).
 */
exports.ExtractedOperationSchema = zod_1.z.object({
    intent: exports.AiIntentSchema,
    title: zod_1.z.string().min(1).max(200).nullable().optional(),
    description: zod_1.z.string().max(2000).nullable().optional(),
    category: zod_1.z.string().max(50).nullable().optional(),
    priority: exports.TaskPrioritySchema.nullable().optional(),
    // ISO date (YYYY-MM-DD) and time (HH:mm, 24h) resolved against the user's timezone.
    // The AI/local layer must resolve these itself — never hand the model a hardcoded "today".
    startDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    startTime: zod_1.z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    deadlineDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    deadlineTime: zod_1.z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    estimatedDurationMinutes: zod_1.z.number().int().positive().nullable().optional(),
    reminderMinutesBefore: zod_1.z.array(zod_1.z.number().int().nonnegative()).max(10).default([]),
    recurrence: exports.RecurrenceSchema,
    /** Free-text description of which existing task this refers to (for UPDATE/DELETE/COMPLETE/RESCHEDULE). */
    referencedTaskQuery: zod_1.z.string().max(200).nullable().optional(),
    /** Resolved task id once the backend matches referencedTaskQuery against the user's tasks. */
    referencedTaskId: zod_1.z.string().uuid().nullable().optional(),
    confidence: zod_1.z.number().min(0).max(1),
});
exports.ClarificationSchema = zod_1.z.object({
    question: zod_1.z.string().min(1).max(300),
    options: zod_1.z.array(zod_1.z.string().min(1).max(100)).max(6).default([]),
    /** Index into operations[] this clarification blocks, if applicable. */
    relatedOperationIndex: zod_1.z.number().int().nonnegative().nullable().optional(),
});
exports.ExtractionResponseSchema = zod_1.z.object({
    operations: zod_1.z.array(exports.ExtractedOperationSchema).max(10).default([]),
    needsClarification: zod_1.z.boolean().default(false),
    clarification: exports.ClarificationSchema.nullable().optional(),
    /** Natural-language reply to show in chat (used for GENERAL_CONVERSATION / GET_SUMMARY / errors). */
    assistantReply: zod_1.z.string().max(2000).nullable().optional(),
});
exports.ChatRequestSchema = zod_1.z.object({
    message: zod_1.z.string().min(1).max(2000),
    clientMessageId: zod_1.z.string().uuid(),
    timezone: zod_1.z.string().min(1),
    localIsoDateTime: zod_1.z.string().datetime(),
    conversationId: zod_1.z.string().uuid().optional(),
    /** Id of the message the user swiped to reply to, if any. */
    quotedMessageId: zod_1.z.string().uuid().nullable().optional(),
});
