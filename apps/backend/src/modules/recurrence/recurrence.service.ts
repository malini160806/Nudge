import { Injectable } from '@nestjs/common';
import { addDays, addHours, addMonths, addWeeks, addYears } from 'date-fns';
import type { RecurrenceRule } from '@prisma/client';

@Injectable()
export class RecurrenceService {
  /**
   * Computes the next occurrence's reference instant after `from`, or null
   * if the rule has reached its end date / occurrence count.
   */
  computeNext(rule: RecurrenceRule, from: Date): Date | null {
    if (rule.endDate && from >= rule.endDate) return null;
    if (rule.count != null && rule.occurrencesCreated >= rule.count) return null;

    let next: Date;
    switch (rule.frequency) {
      case 'HOURLY_INTERVAL':
        next = addHours(from, rule.interval);
        break;
      case 'DAILY':
        next = addDays(from, rule.interval);
        break;
      case 'WEEKLY':
        next = this.nextWeekly(rule, from);
        break;
      case 'MONTHLY':
        next = addMonths(from, rule.interval);
        break;
      case 'YEARLY':
        next = addYears(from, rule.interval);
        break;
      case 'CUSTOM':
      default:
        next = addDays(from, rule.interval);
        break;
    }

    if (rule.endDate && next > rule.endDate) return null;
    return next;
  }

  private nextWeekly(rule: RecurrenceRule, from: Date): Date {
    if (!rule.byWeekday.length) return addWeeks(from, rule.interval);

    const sorted = [...rule.byWeekday].sort((a, b) => a - b);
    const currentDay = from.getDay();
    const sameWeekMatch = sorted.find((d) => d > currentDay);
    if (sameWeekMatch !== undefined) {
      return addDays(from, sameWeekMatch - currentDay);
    }
    // Wrap to the first matching weekday after `interval` weeks.
    const daysUntilFirst = (7 - currentDay) + sorted[0];
    return addDays(from, daysUntilFirst + (rule.interval - 1) * 7);
  }
}
