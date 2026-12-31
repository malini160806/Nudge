"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncPushSchema = exports.UpdateTaskDtoSchema = exports.CreateTaskDtoSchema = exports.TaskStatusSchema = void 0;
const zod_1 = require("zod");
const ai_schema_js_1 = require("./ai-schema.js");
exports.TaskStatusSchema = zod_1.z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
exports.CreateTaskDtoSchema = zod_1.z.object({
    /** Client-generated UUID, so an offline-created task keeps the same id after it syncs to the server. */
    id: zod_1.z.string().uuid().optional(),
    title: zod_1.z.string().min(1).max(200),
    description: zod_1.z.string().max(2000).nullable().optional(),
    categoryId: zod_1.z.string().uuid().nullable().optional(),
    categoryName: zod_1.z.string().max(50).nullable().optional(),
    priority: ai_schema_js_1.TaskPrioritySchema.default('MEDIUM'),
    startAt: zod_1.z.string().datetime().nullable().optional(),
    dueAt: zod_1.z.string().datetime().nullable().optional(),
    timezone: zod_1.z.string(),
    estimatedDuration: zod_1.z.number().int().positive().nullable().optional(),
    reminderMinutesBefore: zod_1.z.array(zod_1.z.number().int().nonnegative()).default([30, 10, 0]),
    recurrenceRule: zod_1.z
        .object({
        frequency: zod_1.z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'HOURLY_INTERVAL', 'CUSTOM']),
        interval: zod_1.z.number().int().positive().default(1),
        byWeekday: zod_1.z.array(zod_1.z.number().int().min(0).max(6)).optional(),
        byHour: zod_1.z.array(zod_1.z.number().int().min(0).max(23)).optional(),
        endDate: zod_1.z.string().datetime().nullable().optional(),
        count: zod_1.z.number().int().positive().nullable().optional(),
    })
        .nullable()
        .optional(),
    sourceMessageId: zod_1.z.string().uuid().nullable().optional(),
    /** Client-generated (or server-derived, e.g. `${clientMessageId}:${opIndex}`) key so retried requests never create duplicate tasks. */
    idempotencyKey: zod_1.z.string().min(1).max(200),
});
exports.UpdateTaskDtoSchema = exports.CreateTaskDtoSchema.partial().extend({
    status: exports.TaskStatusSchema.optional(),
});
exports.SyncPushSchema = zod_1.z.object({
    operations: zod_1.z.array(zod_1.z.object({
        id: zod_1.z.string().uuid(),
        entityType: zod_1.z.enum(['TASK', 'SUBTASK', 'REMINDER', 'CHAT_MESSAGE']),
        operationType: zod_1.z.enum(['CREATE', 'UPDATE', 'DELETE', 'COMPLETE']),
        entityId: zod_1.z.string().uuid(),
        payload: zod_1.z.record(zod_1.z.string(), zod_1.z.unknown()),
        idempotencyKey: zod_1.z.string().uuid(),
        clientTimestamp: zod_1.z.string().datetime(),
    })),
    deviceId: zod_1.z.string(),
    lastSyncedAt: zod_1.z.string().datetime().nullable(),
});
