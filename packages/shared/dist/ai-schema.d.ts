import { z } from 'zod';
/**
 * Contract between the Gemini extraction layer and the rest of the app.
 * Every AI response from the backend MUST validate against ExtractionResponseSchema
 * before any task mutation is executed. Never trust raw model output.
 */
export declare const AiIntentSchema: z.ZodEnum<{
    CREATE_TASK: "CREATE_TASK";
    UPDATE_TASK: "UPDATE_TASK";
    DELETE_TASK: "DELETE_TASK";
    COMPLETE_TASK: "COMPLETE_TASK";
    RESCHEDULE_TASK: "RESCHEDULE_TASK";
    SET_REMINDER: "SET_REMINDER";
    REMOVE_REMINDER: "REMOVE_REMINDER";
    CREATE_RECURRING_TASK: "CREATE_RECURRING_TASK";
    LIST_TASKS: "LIST_TASKS";
    SEARCH_TASKS: "SEARCH_TASKS";
    GET_SUMMARY: "GET_SUMMARY";
    GENERAL_CONVERSATION: "GENERAL_CONVERSATION";
}>;
export declare const TaskPrioritySchema: z.ZodEnum<{
    LOW: "LOW";
    MEDIUM: "MEDIUM";
    HIGH: "HIGH";
    URGENT: "URGENT";
}>;
export declare const RecurrenceSchema: z.ZodOptional<z.ZodNullable<z.ZodObject<{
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
    endDate: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    count: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strip>>>;
/**
 * One atomic task operation extracted from a user message.
 * A single message can yield multiple of these (e.g. three tasks in one sentence).
 */
export declare const ExtractedOperationSchema: z.ZodObject<{
    intent: z.ZodEnum<{
        CREATE_TASK: "CREATE_TASK";
        UPDATE_TASK: "UPDATE_TASK";
        DELETE_TASK: "DELETE_TASK";
        COMPLETE_TASK: "COMPLETE_TASK";
        RESCHEDULE_TASK: "RESCHEDULE_TASK";
        SET_REMINDER: "SET_REMINDER";
        REMOVE_REMINDER: "REMOVE_REMINDER";
        CREATE_RECURRING_TASK: "CREATE_RECURRING_TASK";
        LIST_TASKS: "LIST_TASKS";
        SEARCH_TASKS: "SEARCH_TASKS";
        GET_SUMMARY: "GET_SUMMARY";
        GENERAL_CONVERSATION: "GENERAL_CONVERSATION";
    }>;
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    category: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    priority: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        LOW: "LOW";
        MEDIUM: "MEDIUM";
        HIGH: "HIGH";
        URGENT: "URGENT";
    }>>>;
    startDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    startTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    deadlineDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    deadlineTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    estimatedDurationMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reminderMinutesBefore: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
    recurrence: z.ZodOptional<z.ZodNullable<z.ZodObject<{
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
        endDate: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        count: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    }, z.core.$strip>>>;
    referencedTaskQuery: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    referencedTaskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    confidence: z.ZodNumber;
}, z.core.$strip>;
export type ExtractedOperation = z.infer<typeof ExtractedOperationSchema>;
export declare const ClarificationSchema: z.ZodObject<{
    question: z.ZodString;
    options: z.ZodDefault<z.ZodArray<z.ZodString>>;
    relatedOperationIndex: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
export declare const ExtractionResponseSchema: z.ZodObject<{
    operations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        intent: z.ZodEnum<{
            CREATE_TASK: "CREATE_TASK";
            UPDATE_TASK: "UPDATE_TASK";
            DELETE_TASK: "DELETE_TASK";
            COMPLETE_TASK: "COMPLETE_TASK";
            RESCHEDULE_TASK: "RESCHEDULE_TASK";
            SET_REMINDER: "SET_REMINDER";
            REMOVE_REMINDER: "REMOVE_REMINDER";
            CREATE_RECURRING_TASK: "CREATE_RECURRING_TASK";
            LIST_TASKS: "LIST_TASKS";
            SEARCH_TASKS: "SEARCH_TASKS";
            GET_SUMMARY: "GET_SUMMARY";
            GENERAL_CONVERSATION: "GENERAL_CONVERSATION";
        }>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        category: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        priority: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            LOW: "LOW";
            MEDIUM: "MEDIUM";
            HIGH: "HIGH";
            URGENT: "URGENT";
        }>>>;
        startDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        startTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        deadlineDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        deadlineTime: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        estimatedDurationMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        reminderMinutesBefore: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
        recurrence: z.ZodOptional<z.ZodNullable<z.ZodObject<{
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
            endDate: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            count: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
        }, z.core.$strip>>>;
        referencedTaskQuery: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        referencedTaskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confidence: z.ZodNumber;
    }, z.core.$strip>>>;
    needsClarification: z.ZodDefault<z.ZodBoolean>;
    clarification: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        question: z.ZodString;
        options: z.ZodDefault<z.ZodArray<z.ZodString>>;
        relatedOperationIndex: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strip>>>;
    assistantReply: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type ExtractionResponse = z.infer<typeof ExtractionResponseSchema>;
export declare const ChatRequestSchema: z.ZodObject<{
    message: z.ZodString;
    clientMessageId: z.ZodString;
    timezone: z.ZodString;
    localIsoDateTime: z.ZodString;
    conversationId: z.ZodOptional<z.ZodString>;
    quotedMessageId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type ChatRequest = z.infer<typeof ChatRequestSchema>;
