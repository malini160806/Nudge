export declare const TaskStatus: {
    readonly PENDING: "PENDING";
    readonly IN_PROGRESS: "IN_PROGRESS";
    readonly COMPLETED: "COMPLETED";
    readonly CANCELLED: "CANCELLED";
};
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];
export declare const TaskPriority: {
    readonly LOW: "LOW";
    readonly MEDIUM: "MEDIUM";
    readonly HIGH: "HIGH";
    readonly URGENT: "URGENT";
};
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];
export declare const DefaultCategory: {
    readonly PERSONAL: "Personal";
    readonly WORK: "Work";
    readonly ACADEMIC: "Academic";
    readonly HEALTH: "Health";
    readonly FINANCE: "Finance";
    readonly SHOPPING: "Shopping";
    readonly MEETINGS: "Meetings";
    readonly DEVELOPMENT: "Development";
    readonly OTHERS: "Others";
};
export type DefaultCategory = (typeof DefaultCategory)[keyof typeof DefaultCategory];
export declare const RecurrenceFrequency: {
    readonly DAILY: "DAILY";
    readonly WEEKLY: "WEEKLY";
    readonly MONTHLY: "MONTHLY";
    readonly YEARLY: "YEARLY";
    readonly HOURLY_INTERVAL: "HOURLY_INTERVAL";
    readonly CUSTOM: "CUSTOM";
};
export type RecurrenceFrequency = (typeof RecurrenceFrequency)[keyof typeof RecurrenceFrequency];
export declare const ChatRole: {
    readonly USER: "USER";
    readonly ASSISTANT: "ASSISTANT";
    readonly SYSTEM: "SYSTEM";
};
export type ChatRole = (typeof ChatRole)[keyof typeof ChatRole];
export declare const MessageType: {
    readonly TEXT: "TEXT";
    readonly TASK_CARD: "TASK_CARD";
    readonly TASK_LIST: "TASK_LIST";
    readonly CLARIFICATION: "CLARIFICATION";
    readonly SUMMARY: "SUMMARY";
};
export type MessageType = (typeof MessageType)[keyof typeof MessageType];
export declare const AiIntent: {
    readonly CREATE_TASK: "CREATE_TASK";
    readonly UPDATE_TASK: "UPDATE_TASK";
    readonly DELETE_TASK: "DELETE_TASK";
    readonly COMPLETE_TASK: "COMPLETE_TASK";
    readonly RESCHEDULE_TASK: "RESCHEDULE_TASK";
    readonly SET_REMINDER: "SET_REMINDER";
    readonly REMOVE_REMINDER: "REMOVE_REMINDER";
    readonly CREATE_RECURRING_TASK: "CREATE_RECURRING_TASK";
    readonly LIST_TASKS: "LIST_TASKS";
    readonly SEARCH_TASKS: "SEARCH_TASKS";
    readonly GET_SUMMARY: "GET_SUMMARY";
    readonly GENERAL_CONVERSATION: "GENERAL_CONVERSATION";
};
export type AiIntent = (typeof AiIntent)[keyof typeof AiIntent];
export declare const SyncOperationType: {
    readonly CREATE: "CREATE";
    readonly UPDATE: "UPDATE";
    readonly DELETE: "DELETE";
    readonly COMPLETE: "COMPLETE";
};
export type SyncOperationType = (typeof SyncOperationType)[keyof typeof SyncOperationType];
export declare const SyncEntityType: {
    readonly TASK: "TASK";
    readonly SUBTASK: "SUBTASK";
    readonly REMINDER: "REMINDER";
    readonly CHAT_MESSAGE: "CHAT_MESSAGE";
};
export type SyncEntityType = (typeof SyncEntityType)[keyof typeof SyncEntityType];
