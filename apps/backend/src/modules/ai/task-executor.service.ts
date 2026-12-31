import { Injectable, Logger } from '@nestjs/common';
import type { ExtractedOperation, ExtractionResponse } from '@nudge/shared';
import { TasksService } from '../tasks/tasks.service.js';
import { combineLocalDateTime, todayLocalDateString } from '../../common/utils/datetime.util.js';

export interface ExecutorReply {
  type: 'TEXT' | 'TASK_CARD' | 'TASK_LIST' | 'CLARIFICATION' | 'SUMMARY';
  content: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class TaskExecutorService {
  private readonly logger = new Logger(TaskExecutorService.name);

  constructor(private readonly tasks: TasksService) {}

  async execute(userId: string, response: ExtractionResponse, timezone: string, sourceMessageId?: string): Promise<ExecutorReply[]> {
    if (response.needsClarification && response.clarification) {
      return [
        {
          type: 'CLARIFICATION',
          content: response.clarification.question,
          metadata: { options: response.clarification.options, operationIndex: response.clarification.relatedOperationIndex },
        },
      ];
    }

    if (response.operations.length === 0) {
      return [{ type: 'TEXT', content: response.assistantReply ?? "I'm not sure how to help with that yet." }];
    }

    const replies: ExecutorReply[] = [];
    for (let i = 0; i < response.operations.length; i++) {
      const op = response.operations[i];
      try {
        const reply = await this.executeOne(userId, op, timezone, sourceMessageId ? `${sourceMessageId}:${i}` : undefined);
        if (reply) replies.push(reply);
      } catch (error) {
        this.logger.error(`Failed to execute operation ${op.intent}`, error as Error);
        replies.push({ type: 'TEXT', content: `Sorry, I couldn't complete that: ${(error as Error).message}` });
      }
    }
    return replies;
  }

  private async executeOne(userId: string, op: ExtractedOperation, timezone: string, idempotencyKey?: string): Promise<ExecutorReply | null> {
    switch (op.intent) {
      case 'CREATE_TASK':
      case 'CREATE_RECURRING_TASK':
        return this.createTask(userId, op, timezone, idempotencyKey);
      case 'UPDATE_TASK':
      case 'RESCHEDULE_TASK':
        return this.updateTask(userId, op, timezone);
      case 'COMPLETE_TASK':
        return this.completeTask(userId, op);
      case 'DELETE_TASK':
        return this.deleteTask(userId, op);
      case 'SET_REMINDER':
        return this.setReminder(userId, op);
      case 'REMOVE_REMINDER':
        return this.removeReminder(userId, op);
      case 'LIST_TASKS':
      case 'SEARCH_TASKS':
        return this.listOrSearch(userId, op);
      case 'GET_SUMMARY':
        return this.summary(userId);
      case 'GENERAL_CONVERSATION':
      default:
        return { type: 'TEXT', content: op.title ?? "Hi! What would you like to do today?" };
    }
  }

  private async createTask(userId: string, op: ExtractedOperation, timezone: string, idempotencyKey?: string): Promise<ExecutorReply> {
    const deadlineDate = op.deadlineDate ?? (op.deadlineTime ? todayLocalDateString(timezone) : null);
    const startDate = op.startDate ?? (op.startTime ? todayLocalDateString(timezone) : null);

    const dueAt = combineLocalDateTime(deadlineDate, op.deadlineTime, timezone);
    const startAt = combineLocalDateTime(startDate, op.startTime, timezone);

    const recurrence = op.recurrence ?? (op.intent === 'CREATE_RECURRING_TASK' ? { frequency: 'DAILY' as const, interval: 1 } : null);

    const task = await this.tasks.create(
      userId,
      {
        title: op.title ?? 'Untitled task',
        description: op.description ?? null,
        categoryName: op.category ?? null,
        priority: op.priority ?? 'MEDIUM',
        startAt: startAt?.toISOString(),
        dueAt: dueAt?.toISOString(),
        timezone,
        estimatedDuration: op.estimatedDurationMinutes ?? null,
        reminderMinutesBefore: op.reminderMinutesBefore.length ? op.reminderMinutesBefore : [30, 10, 0],
        recurrenceRule: recurrence
          ? {
              frequency: recurrence.frequency,
              interval: recurrence.interval,
              byWeekday: recurrence.byWeekday ?? undefined,
              byHour: recurrence.byHour ?? undefined,
              endDate: recurrence.endDate ?? undefined,
              count: recurrence.count ?? undefined,
            }
          : null,
        idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
      },
      'CHAT',
    );

    return { type: 'TASK_CARD', content: 'Task added successfully.', metadata: { taskId: task.id } };
  }

  private async updateTask(userId: string, op: ExtractedOperation, timezone: string): Promise<ExecutorReply> {
    if (!op.referencedTaskId) return { type: 'TEXT', content: "I couldn't find that task." };

    const dueAt = combineLocalDateTime(op.deadlineDate, op.deadlineTime, timezone);
    const startAt = combineLocalDateTime(op.startDate, op.startTime, timezone);

    const task = await this.tasks.update(userId, op.referencedTaskId, {
      ...(op.title ? { title: op.title } : {}),
      ...(op.priority ? { priority: op.priority } : {}),
      ...(op.category ? { categoryName: op.category } : {}),
      ...(dueAt ? { dueAt: dueAt.toISOString() } : {}),
      ...(startAt ? { startAt: startAt.toISOString() } : {}),
      ...(op.reminderMinutesBefore.length ? { reminderMinutesBefore: op.reminderMinutesBefore } : {}),
    }, 'CHAT');

    return { type: 'TASK_CARD', content: 'Task updated.', metadata: { taskId: task.id } };
  }

  private async completeTask(userId: string, op: ExtractedOperation): Promise<ExecutorReply> {
    if (!op.referencedTaskId) return { type: 'TEXT', content: "I couldn't find that task to complete." };
    const task = await this.tasks.update(userId, op.referencedTaskId, { status: 'COMPLETED' }, 'CHAT');
    return { type: 'TASK_CARD', content: `Nice work! "${task.title}" is marked complete.`, metadata: { taskId: task.id } };
  }

  private async deleteTask(userId: string, op: ExtractedOperation): Promise<ExecutorReply> {
    if (!op.referencedTaskId) return { type: 'TEXT', content: "I couldn't find that task to delete." };
    const task = await this.tasks.getByIdOrThrow(userId, op.referencedTaskId);
    await this.tasks.remove(userId, op.referencedTaskId, 'CHAT');
    return { type: 'TEXT', content: `Deleted "${task.title}".` };
  }

  private async setReminder(userId: string, op: ExtractedOperation): Promise<ExecutorReply> {
    if (!op.referencedTaskId) return { type: 'TEXT', content: "I couldn't find that task to set a reminder on." };
    const minutes = op.reminderMinutesBefore.length ? op.reminderMinutesBefore : [15];
    const task = await this.tasks.update(userId, op.referencedTaskId, { reminderMinutesBefore: minutes }, 'CHAT');
    return { type: 'TASK_CARD', content: 'Reminder set.', metadata: { taskId: task.id } };
  }

  private async removeReminder(userId: string, op: ExtractedOperation): Promise<ExecutorReply> {
    if (!op.referencedTaskId) return { type: 'TEXT', content: "I couldn't find that task." };
    const task = await this.tasks.update(userId, op.referencedTaskId, { reminderMinutesBefore: [] }, 'CHAT');
    return { type: 'TASK_CARD', content: 'Reminder removed.', metadata: { taskId: task.id } };
  }

  private async listOrSearch(userId: string, op: ExtractedOperation): Promise<ExecutorReply> {
    const tasks = op.referencedTaskQuery
      ? (await this.tasks.findCandidatesByText(userId, op.referencedTaskQuery, 20)).map((c) => c.task)
      : await this.tasks.list(userId, { view: 'all', limit: 20 } as never);

    if (tasks.length === 0) return { type: 'TEXT', content: "You don't have any tasks matching that right now." };
    return {
      type: 'TASK_LIST',
      content: `You have ${tasks.length} task${tasks.length === 1 ? '' : 's'}.`,
      metadata: { taskIds: tasks.map((t) => t.id) },
    };
  }

  private async summary(userId: string): Promise<ExecutorReply> {
    const [pending, overdue, highPriority] = await Promise.all([
      this.tasks.list(userId, { view: 'all', status: 'PENDING', limit: 50 } as never),
      this.tasks.list(userId, { view: 'overdue', limit: 50 } as never),
      this.tasks.list(userId, { view: 'high_priority', limit: 50 } as never),
    ]);

    const next = [...pending].filter((t) => t.dueAt).sort((a, b) => (a.dueAt!.getTime() - b.dueAt!.getTime()))[0];

    let content = `You have ${pending.length} pending task${pending.length === 1 ? '' : 's'}`;
    if (overdue.length) content += `, ${overdue.length} overdue`;
    if (highPriority.length) content += `, ${highPriority.length} high priority`;
    content += '.';

    if (next?.dueAt) {
      const minutesLeft = Math.round((next.dueAt.getTime() - Date.now()) / 60_000);
      if (minutesLeft > 0) {
        content += ` "${next.title}" is due in ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'} — I'd tackle that first.`;
      } else {
        content += ` "${next.title}" is already overdue.`;
      }
    }

    return { type: 'SUMMARY', content, metadata: { taskIds: pending.map((t) => t.id) } };
  }
}
