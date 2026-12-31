import { Injectable, Logger } from '@nestjs/common';
import type { SyncPushRequest } from '@nudge/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { toInputJson } from '../tasks/task-activity.service.js';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tasks: TasksService,
  ) {}

  /** Applies queued offline operations idempotently and reports per-operation outcome. */
  async push(userId: string, request: SyncPushRequest) {
    const results: Array<{ idempotencyKey: string; status: 'APPLIED' | 'FAILED' | 'SKIPPED'; error?: string }> = [];

    for (const op of request.operations) {
      const existing = await this.prisma.syncOperation.findUnique({ where: { idempotencyKey: op.idempotencyKey } });
      if (existing?.status === 'APPLIED') {
        results.push({ idempotencyKey: op.idempotencyKey, status: 'SKIPPED' });
        continue;
      }

      const record = existing ?? (await this.prisma.syncOperation.create({
        data: {
          userId,
          deviceId: request.deviceId,
          entityType: op.entityType,
          entityId: op.entityId,
          operationType: op.operationType,
          payload: toInputJson(op.payload) ?? {},
          idempotencyKey: op.idempotencyKey,
          clientTimestamp: new Date(op.clientTimestamp),
        },
      }));

      try {
        await this.applyOperation(userId, op);
        await this.prisma.syncOperation.update({ where: { id: record.id }, data: { status: 'APPLIED', appliedAt: new Date() } });
        results.push({ idempotencyKey: op.idempotencyKey, status: 'APPLIED' });
      } catch (error) {
        const message = (error as Error).message;
        this.logger.warn(`Sync op ${op.idempotencyKey} failed: ${message}`);
        await this.prisma.syncOperation.update({ where: { id: record.id }, data: { status: 'FAILED', errorMessage: message } });
        results.push({ idempotencyKey: op.idempotencyKey, status: 'FAILED', error: message });
      }
    }

    return { results, serverTime: new Date().toISOString() };
  }

  private async applyOperation(userId: string, op: SyncPushRequest['operations'][number]) {
    if (op.entityType !== 'TASK') return; // Subtask/Reminder/ChatMessage sync can be added the same way as needed.

    switch (op.operationType) {
      case 'CREATE':
        await this.tasks.create(userId, op.payload as never, 'MANUAL');
        break;
      case 'UPDATE':
        await this.tasks.update(userId, op.entityId, op.payload as never, 'MANUAL');
        break;
      case 'COMPLETE':
        await this.tasks.update(userId, op.entityId, { status: 'COMPLETED' }, 'MANUAL');
        break;
      case 'DELETE':
        await this.tasks.remove(userId, op.entityId, 'MANUAL');
        break;
    }
  }

  /** Returns everything touched since `since`, for the client to merge into its local SQLite store. */
  async pull(userId: string, since: string | null) {
    const sinceDate = since ? new Date(since) : new Date(0);

    const [tasks, categories] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId, updatedAt: { gt: sinceDate } },
        include: { subtasks: true, reminders: true, category: true },
      }),
      this.prisma.category.findMany({ where: { OR: [{ userId: null }, { userId }] } }),
    ]);

    return { tasks, categories, serverTime: new Date().toISOString() };
  }
}
