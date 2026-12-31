export const TaskStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export const DefaultCategory = {
  PERSONAL: 'Personal',
  WORK: 'Work',
  ACADEMIC: 'Academic',
  HEALTH: 'Health',
  FINANCE: 'Finance',
  SHOPPING: 'Shopping',
  MEETINGS: 'Meetings',
  DEVELOPMENT: 'Development',
  OTHERS: 'Others',
} as const;
export type DefaultCategory = (typeof DefaultCategory)[keyof typeof DefaultCategory];

export const RecurrenceFrequency = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  YEARLY: 'YEARLY',
  HOURLY_INTERVAL: 'HOURLY_INTERVAL',
  CUSTOM: 'CUSTOM',
} as const;
export type RecurrenceFrequency = (typeof RecurrenceFrequency)[keyof typeof RecurrenceFrequency];

export const ChatRole = {
  USER: 'USER',
  ASSISTANT: 'ASSISTANT',
  SYSTEM: 'SYSTEM',
} as const;
export type ChatRole = (typeof ChatRole)[keyof typeof ChatRole];

export const MessageType = {
  TEXT: 'TEXT',
  TASK_CARD: 'TASK_CARD',
  TASK_LIST: 'TASK_LIST',
  CLARIFICATION: 'CLARIFICATION',
  SUMMARY: 'SUMMARY',
} as const;
export type MessageType = (typeof MessageType)[keyof typeof MessageType];

export const AiIntent = {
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
} as const;
export type AiIntent = (typeof AiIntent)[keyof typeof AiIntent];

export const SyncOperationType = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  COMPLETE: 'COMPLETE',
} as const;
export type SyncOperationType = (typeof SyncOperationType)[keyof typeof SyncOperationType];

export const SyncEntityType = {
  TASK: 'TASK',
  SUBTASK: 'SUBTASK',
  REMINDER: 'REMINDER',
  CHAT_MESSAGE: 'CHAT_MESSAGE',
} as const;
export type SyncEntityType = (typeof SyncEntityType)[keyof typeof SyncEntityType];
