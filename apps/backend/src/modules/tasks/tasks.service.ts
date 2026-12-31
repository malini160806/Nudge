import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import { RemindersService } from '../reminders/reminders.service.js';
import { RecurrenceService } from '../recurrence/recurrence.service.js';
import { TaskActivityService, type TaskActivitySource } from './task-activity.service.js';
import type { TaskFilterDto } from './tasks.schema.js';
import type { CreateTaskDto, UpdateTaskDto } from '@nudge/shared';

const TASK_INCLUDE = {
  category: { select: { id: true, name: true, color: true } },
  subtasks: { orderBy: { position: 'asc' } },
  reminders: { where: { status: { in: ['SCHEDULED', 'SNOOZED'] } }, orderBy: { remindAt: 'asc' } },
} satisfies Prisma.TaskInclude;

type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof TASK_INCLUDE }>;

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categories: CategoriesService,
    private readonly reminders: RemindersService,
    private readonly recurrence: RecurrenceService,
    private readonly activity: TaskActivityService,
  ) {}

  private hydrate(task: TaskWithRelations) {
    const isOverdue = !!task.dueAt && task.dueAt.getTime() < Date.now() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
    return { ...task, isOverdue };
  }

  private async resolveCategoryId(userId: string, categoryId?: string | null, categoryName?: string | null) {
    if (categoryId) return categoryId;
    if (categoryName) return (await this.categories.findOrCreateByName(userId, categoryName)).id;
    return null;
  }

  async create(userId: string, dto: CreateTaskDto, source: TaskActivitySource = 'MANUAL') {
    const existing = await this.prisma.task.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: TASK_INCLUDE,
    });
    if (existing) return this.hydrate(existing);

    const categoryId = await this.resolveCategoryId(userId, dto.categoryId, dto.categoryName);

    let recurrenceRuleId: string | null = null;
    if (dto.recurrenceRule) {
      const rule = await this.prisma.recurrenceRule.create({
        data: {
          frequency: dto.recurrenceRule.frequency,
          interval: dto.recurrenceRule.interval,
          byWeekday: dto.recurrenceRule.byWeekday ?? [],
          byHour: dto.recurrenceRule.byHour ?? [],
          endDate: dto.recurrenceRule.endDate ? new Date(dto.recurrenceRule.endDate) : null,
          count: dto.recurrenceRule.count ?? null,
        },
      });
      recurrenceRuleId = rule.id;
    }

    const task = await this.prisma.task.create({
      data: {
        id: dto.id,
        userId,
        title: dto.title,
        description: dto.description ?? null,
        categoryId,
        priority: dto.priority ?? 'MEDIUM',
        status: 'PENDING',
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        timezone: dto.timezone,
        estimatedDuration: dto.estimatedDuration ?? null,
        sourceMessageId: dto.sourceMessageId ?? null,
        recurrenceRuleId,
        idempotencyKey: dto.idempotencyKey,
      },
      include: TASK_INCLUDE,
    });

    if (task.dueAt) {
      await this.reminders.replaceRemindersForTask(task.id, task.dueAt, dto.reminderMinutesBefore ?? [30, 10, 0]);
    }

    await this.activity.log(task.id, userId, 'CREATED', { title: task.title, dueAt: task.dueAt }, source);
    return this.getByIdOrThrow(userId, task.id);
  }

  async getByIdOrThrow(userId: string, id: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, userId, deletedAt: null },
      include: TASK_INCLUDE,
    });
    if (!task) throw new NotFoundException('Task not found');
    return this.hydrate(task);
  }

  async list(userId: string, filter: TaskFilterDto) {
    const now = new Date();
    const where: Prisma.TaskWhereInput = { userId, deletedAt: null };

    if (filter.categoryId) where.categoryId = filter.categoryId;
    if (filter.priority) where.priority = filter.priority;
    if (filter.pinned !== undefined) where.isPinned = filter.pinned;
    if (filter.status) where.status = filter.status;
    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }
    if (filter.from || filter.to) {
      where.dueAt = {
        ...(filter.from ? { gte: new Date(filter.from) } : {}),
        ...(filter.to ? { lte: new Date(filter.to) } : {}),
      };
    }

    switch (filter.view) {
      case 'overdue':
        where.dueAt = { lt: now };
        where.status = { notIn: ['COMPLETED', 'CANCELLED'] };
        break;
      case 'completed':
        where.status = 'COMPLETED';
        break;
      case 'high_priority':
        where.priority = { in: ['HIGH', 'URGENT'] };
        where.status = { notIn: ['COMPLETED', 'CANCELLED'] };
        break;
      case 'unscheduled':
        where.dueAt = null;
        where.status = { notIn: ['COMPLETED', 'CANCELLED'] };
        break;
      case 'upcoming':
        where.dueAt = { gt: now };
        where.status = { notIn: ['COMPLETED', 'CANCELLED'] };
        break;
      default:
        break;
    }

    const tasks = await this.prisma.task.findMany({
      where,
      include: TASK_INCLUDE,
      orderBy: [{ isPinned: 'desc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      take: filter.limit,
      ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
    });

    return tasks.map((t) => this.hydrate(t));
  }

  async update(userId: string, id: string, dto: UpdateTaskDto, source: TaskActivitySource = 'MANUAL') {
    const current = await this.prisma.task.findFirst({ where: { id, userId, deletedAt: null } });
    if (!current) throw new NotFoundException('Task not found');

    const categoryId = dto.categoryId !== undefined || dto.categoryName
      ? await this.resolveCategoryId(userId, dto.categoryId, dto.categoryName)
      : undefined;

    const data: Prisma.TaskUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description;
    if (categoryId !== undefined) data.category = categoryId ? { connect: { id: categoryId } } : { disconnect: true };
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.startAt !== undefined) data.startAt = dto.startAt ? new Date(dto.startAt) : null;
    if (dto.dueAt !== undefined) data.dueAt = dto.dueAt ? new Date(dto.dueAt) : null;
    if (dto.timezone !== undefined) data.timezone = dto.timezone;
    if (dto.estimatedDuration !== undefined) data.estimatedDuration = dto.estimatedDuration;

    const willComplete = dto.status === 'COMPLETED' && current.status !== 'COMPLETED';
    if (dto.status !== undefined) {
      data.status = dto.status;
      if (willComplete) data.completedAt = new Date();
      if (dto.status !== 'COMPLETED' && current.status === 'COMPLETED') data.completedAt = null;
    }

    const updated = await this.prisma.task.update({ where: { id }, data, include: TASK_INCLUDE });

    const dueAtChanged = dto.dueAt !== undefined && current.dueAt?.getTime() !== updated.dueAt?.getTime();
    if (willComplete) {
      await this.reminders.cancelRemindersForTask(id, 'CANCELLED');
      if (current.recurrenceRuleId) await this.createNextRecurrence(userId, updated);
    } else if (dueAtChanged) {
      const existingOffsets = updated.reminders.map((r) => r.minutesBeforeDue ?? 0);
      const offsets = dto.reminderMinutesBefore ?? (existingOffsets.length ? existingOffsets : [30, 10, 0]);
      if (updated.dueAt) await this.reminders.replaceRemindersForTask(id, updated.dueAt, offsets);
      else await this.reminders.cancelRemindersForTask(id);
    } else if (dto.reminderMinutesBefore && updated.dueAt) {
      await this.reminders.replaceRemindersForTask(id, updated.dueAt, dto.reminderMinutesBefore);
    }

    await this.activity.log(id, userId, willComplete ? 'COMPLETED' : 'UPDATED', dto as Record<string, unknown>, source);
    return this.getByIdOrThrow(userId, id);
  }

  private async createNextRecurrence(userId: string, task: TaskWithRelations) {
    if (!task.recurrenceRuleId || !task.dueAt) return;
    const rule = await this.prisma.recurrenceRule.findUnique({ where: { id: task.recurrenceRuleId } });
    if (!rule) return;

    const nextDue = this.recurrence.computeNext(rule, task.dueAt);
    if (!nextDue) return;

    const durationMs = task.startAt ? task.dueAt.getTime() - task.startAt.getTime() : null;
    const nextStart = durationMs !== null ? new Date(nextDue.getTime() - durationMs) : null;

    await this.prisma.recurrenceRule.update({
      where: { id: rule.id },
      data: { occurrencesCreated: { increment: 1 } },
    });

    await this.create(
      userId,
      {
        title: task.title,
        description: task.description,
        categoryId: task.categoryId,
        priority: task.priority,
        startAt: nextStart?.toISOString(),
        dueAt: nextDue.toISOString(),
        timezone: task.timezone,
        estimatedDuration: task.estimatedDuration,
        reminderMinutesBefore: task.reminders.map((r) => r.minutesBeforeDue ?? 0),
        idempotencyKey: crypto.randomUUID(),
      },
      'SYSTEM',
    );
  }

  async remove(userId: string, id: string, source: TaskActivitySource = 'MANUAL') {
    const current = await this.prisma.task.findFirst({ where: { id, userId, deletedAt: null } });
    if (!current) throw new NotFoundException('Task not found');

    await this.prisma.task.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.reminders.cancelRemindersForTask(id);
    await this.activity.log(id, userId, 'DELETED', { title: current.title }, source);
  }

  async setPinned(userId: string, id: string, isPinned: boolean) {
    await this.getByIdOrThrow(userId, id);
    await this.prisma.task.update({ where: { id }, data: { isPinned } });
    return this.getByIdOrThrow(userId, id);
  }

  // ── Subtasks ──────────────────────────────────────────────────────────

  async addSubtask(userId: string, taskId: string, title: string) {
    await this.getByIdOrThrow(userId, taskId);
    const count = await this.prisma.subtask.count({ where: { taskId } });
    await this.prisma.subtask.create({ data: { taskId, title, position: count } });
    return this.getByIdOrThrow(userId, taskId);
  }

  async updateSubtask(userId: string, taskId: string, subtaskId: string, data: { title?: string; isCompleted?: boolean; position?: number }) {
    await this.getByIdOrThrow(userId, taskId);
    await this.prisma.subtask.update({ where: { id: subtaskId }, data });
    return this.getByIdOrThrow(userId, taskId);
  }

  async removeSubtask(userId: string, taskId: string, subtaskId: string) {
    await this.getByIdOrThrow(userId, taskId);
    await this.prisma.subtask.delete({ where: { id: subtaskId } });
    return this.getByIdOrThrow(userId, taskId);
  }

  // ── AI task-reference resolution ─────────────────────────────────────

  /**
   * Heuristic text match used to resolve phrases like "the assignment" or
   * "my 10am meeting" against the user's active tasks, before falling back
   * to asking Gemini/the user to disambiguate.
   */
  async findCandidatesByText(userId: string, text: string, limit = 5) {
    const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
    const queryNorm = normalize(text);
    const queryTokens = queryNorm.split(/\s+/).filter((t) => t.length > 2);

    const candidates = await this.prisma.task.findMany({
      where: { userId, deletedAt: null, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
      include: TASK_INCLUDE,
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });

    const scored = candidates
      .map((task) => {
        const titleNorm = normalize(task.title);
        const titleTokens = titleNorm.split(/\s+/);
        const overlap = queryTokens.filter((t) => titleTokens.includes(t)).length;
        const substringBonus = queryNorm.length > 2 && titleNorm.includes(queryNorm) ? 3 : 0;
        const containedBonus = titleNorm.length > 2 && queryNorm.includes(titleNorm) ? 2 : 0;
        return { task: this.hydrate(task), score: overlap + substringBonus + containedBonus };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return scored;
  }
}
