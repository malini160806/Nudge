import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ReminderStatus } from '@prisma/client';

@Injectable()
export class RemindersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Builds the reminder rows for a task's dueAt, one per requested offset.
   * `0` means "at the deadline itself". Offsets that would fall in the past
   * (relative to `now`) are skipped so completed-looking reminders never fire.
   */
  buildReminderTimes(dueAt: Date, minutesBeforeList: number[], now = new Date()) {
    const seen = new Set<number>();
    return minutesBeforeList
      .filter((m) => {
        if (seen.has(m)) return false;
        seen.add(m);
        return true;
      })
      .map((minutesBeforeDue) => ({
        remindAt: new Date(dueAt.getTime() - minutesBeforeDue * 60_000),
        minutesBeforeDue,
      }))
      .filter((r) => r.remindAt.getTime() > now.getTime());
  }

  async replaceRemindersForTask(taskId: string, dueAt: Date | null, minutesBeforeList: number[]) {
    await this.cancelRemindersForTask(taskId);
    if (!dueAt) return [];

    const rows = this.buildReminderTimes(dueAt, minutesBeforeList);
    if (rows.length === 0) return [];

    await this.prisma.reminder.createMany({
      data: rows.map((r) => ({ taskId, remindAt: r.remindAt, minutesBeforeDue: r.minutesBeforeDue })),
    });
    return this.prisma.reminder.findMany({ where: { taskId }, orderBy: { remindAt: 'asc' } });
  }

  async cancelRemindersForTask(taskId: string, status: ReminderStatus = 'CANCELLED') {
    await this.prisma.reminder.updateMany({
      where: { taskId, status: { in: ['SCHEDULED', 'SNOOZED'] } },
      data: { status },
    });
  }

  async cancelOne(reminderId: string, status: ReminderStatus = 'CANCELLED') {
    return this.prisma.reminder.update({ where: { id: reminderId }, data: { status } });
  }

  async snooze(reminderId: string, minutes: number) {
    const reminder = await this.prisma.reminder.findUniqueOrThrow({ where: { id: reminderId } });
    return this.prisma.reminder.update({
      where: { id: reminderId },
      data: {
        remindAt: new Date(Date.now() + minutes * 60_000),
        status: 'SNOOZED',
        snoozeCount: reminder.snoozeCount + 1,
      },
    });
  }
}
