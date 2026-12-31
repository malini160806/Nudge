import { z } from 'zod';
export declare const TaskStatusSchema: z.ZodEnum<{
    PENDING: "PENDING";
    IN_PROGRESS: "IN_PROGRESS";
    COMPLETED: "COMPLETED";
    CANCELLED: "CANCELLED";
}>;
export declare const CreateTaskDtoSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    categoryId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    categoryName: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    priority: z.ZodDefault<z.ZodEnum<{
        LOW: "LOW";
        MEDIUM: "MEDIUM";
        HIGH: "HIGH";
        URGENT: "URGENT";
    }>>;
    startAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    dueAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    timezone: z.ZodString;
    estimatedDuration: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reminderMinutesBefore: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
    recurrenceRule: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        frequency: z.ZodEnum<{
            DAILY: "DAILY";
            WEEKLY: "WEEKLY";
            MONTHLY: "MONTHLY";
            YEARLY: "YEARLY";
            HOURLY_INTERVAL: "HOURLY_INTERVAL";
            CUSTOM: "CUSTOM";
        }>;
        interval: z.ZodDefault<z.ZodNumber>;
        byWeekday: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        byHour: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        endDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        count: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>>>;
    sourceMessageId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    idempotencyKey: z.ZodString;
}, z.core.$strip>;
export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;
export declare const UpdateTaskDtoSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    categoryId: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    categoryName: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    priority: z.ZodOptional<z.ZodDefault<z.ZodEnum<{
        LOW: "LOW";
        MEDIUM: "MEDIUM";
        HIGH: "HIGH";
        URGENT: "URGENT";
    }>>>;
    startAt: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    dueAt: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    timezone: z.ZodOptional<z.ZodString>;
    estimatedDuration: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    reminderMinutesBefore: z.ZodOptional<z.ZodDefault<z.ZodArray<z.ZodNumber>>>;
    recurrenceRule: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodObject<{
        frequency: z.ZodEnum<{
            DAILY: "DAILY";
            WEEKLY: "WEEKLY";
            MONTHLY: "MONTHLY";
            YEARLY: "YEARLY";
            HOURLY_INTERVAL: "HOURLY_INTERVAL";
            CUSTOM: "CUSTOM";
        }>;
        interval: z.ZodDefault<z.ZodNumber>;
        byWeekday: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        byHour: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        endDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        count: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>>>>;
    sourceMessageId: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    idempotencyKey: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        PENDING: "PENDING";
        IN_PROGRESS: "IN_PROGRESS";
        COMPLETED: "COMPLETED";
        CANCELLED: "CANCELLED";
    }>>;
}, z.core.$strip>;
export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;
export interface TaskDto {
    id: string;
    userId: string;
    title: string;
    description: string | null;
    categoryId: string | null;
    category?: {
        id: string;
        name: string;
        color: string | null;
    } | null;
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
export declare const SyncPushSchema: z.ZodObject<{
    operations: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        entityType: z.ZodEnum<{
            TASK: "TASK";
            SUBTASK: "SUBTASK";
            REMINDER: "REMINDER";
            CHAT_MESSAGE: "CHAT_MESSAGE";
        }>;
        operationType: z.ZodEnum<{
            CREATE: "CREATE";
            UPDATE: "UPDATE";
            DELETE: "DELETE";
            COMPLETE: "COMPLETE";
        }>;
        entityId: z.ZodString;
        payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        idempotencyKey: z.ZodString;
        clientTimestamp: z.ZodString;
    }, z.core.$strip>>;
    deviceId: z.ZodString;
    lastSyncedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type SyncPushRequest = z.infer<typeof SyncPushSchema>;
