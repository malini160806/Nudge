"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncEntityType = exports.SyncOperationType = exports.AiIntent = exports.MessageType = exports.ChatRole = exports.RecurrenceFrequency = exports.DefaultCategory = exports.TaskPriority = exports.TaskStatus = void 0;
exports.TaskStatus = {
    PENDING: 'PENDING',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
};
exports.TaskPriority = {
    LOW: 'LOW',
    MEDIUM: 'MEDIUM',
    HIGH: 'HIGH',
    URGENT: 'URGENT',
};
exports.DefaultCategory = {
    PERSONAL: 'Personal',
    WORK: 'Work',
    ACADEMIC: 'Academic',
    HEALTH: 'Health',
    FINANCE: 'Finance',
    SHOPPING: 'Shopping',
    MEETINGS: 'Meetings',
    DEVELOPMENT: 'Development',
    OTHERS: 'Others',
};
exports.RecurrenceFrequency = {
    DAILY: 'DAILY',
    WEEKLY: 'WEEKLY',
    MONTHLY: 'MONTHLY',
    YEARLY: 'YEARLY',
    HOURLY_INTERVAL: 'HOURLY_INTERVAL',
    CUSTOM: 'CUSTOM',
};
exports.ChatRole = {
    USER: 'USER',
    ASSISTANT: 'ASSISTANT',
    SYSTEM: 'SYSTEM',
};
exports.MessageType = {
    TEXT: 'TEXT',
    TASK_CARD: 'TASK_CARD',
    TASK_LIST: 'TASK_LIST',
    CLARIFICATION: 'CLARIFICATION',
    SUMMARY: 'SUMMARY',
};
exports.AiIntent = {
    CREATE_TASK: 'CREATE_TASK',
    UPDATE_TASK: 'UPDATE_TASK',
    DELETE_TASK: 'DELETE_TASK',
    COMPLETE_TASK: 'COMPLETE_TASK',
    RESCHEDULE_TASK: 'RESCHEDULE_TASK',
    SET_REMINDER: 'SET_REMINDER',
    REMOVE_REMINDER: 'REMOVE_REMINDER',
    CREATE_RECURRING_TASK: 'CREATE_RECURRING_TASK',
    LIST_TASKS: 'LIST_TASKS',
    SEARCH_TASKS: 'SEARCH_TASKS',
    GET_SUMMARY: 'GET_SUMMARY',
    GENERAL_CONVERSATION: 'GENERAL_CONVERSATION',
};
exports.SyncOperationType = {
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
    DELETE: 'DELETE',
    COMPLETE: 'COMPLETE',
};
exports.SyncEntityType = {
    TASK: 'TASK',
    SUBTASK: 'SUBTASK',
    REMINDER: 'REMINDER',
    CHAT_MESSAGE: 'CHAT_MESSAGE',
};
