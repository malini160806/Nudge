import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

export type TaskActivitySource = 'CHAT' | 'MANUAL' | 'SYSTEM' | 'WIDGET';

@Injectable()
export class TaskActivityService {
  constructor(private readonly prisma: PrismaService) {}

  log(taskId: string, userId: string, action: string, changes?: Record<string, unknown>, source: TaskActivitySource = 'MANUAL') {
    return this.prisma.taskActivity.create({
      data: { taskId, userId, action, changes: toInputJson(changes), source },
    });
  }
}

/** Coerces an arbitrary object to a value Prisma's Json columns accept, dropping anything non-serializable. */
export function toInputJson(value: Record<string, unknown> | undefined): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
