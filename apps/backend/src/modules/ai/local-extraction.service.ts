import { Injectable } from '@nestjs/common';
import * as chrono from 'chrono-node';
import type { ExtractedOperation, ExtractionResponse } from '@nudge/shared';

const MULTI_TASK_SEPARATORS = /\b(and|then|also)\b|[,;]/i;
const RECURRENCE_WORDS = /\b(every|daily|each|everyday)\b/i;
const REFERENCE_WORDS = /\b(change|update|reschedule|postpone|delete|remove|cancel|complete|completed|done|finished|mark|remind)\b/i;
const CONVERSATIONAL_WORDS = /^(hi|hello|hey|thanks|thank you|how are you|what can you do|good morning|good night)\b/i;

const CATEGORY_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(assignment|exam|homework|submit|project|study|class|lecture|college|university)\b/i, 'Academic'],
  [/\b(meeting|call|client|standup|sync|interview)\b/i, 'Meetings'],
  [/\b(gym|workout|exercise|run|water|yoga|doctor|medicine|walk)\b/i, 'Health'],
  [/\b(pay|fees|bill|invoice|salary|budget|bank)\b/i, 'Finance'],
  [/\b(buy|groceries|shopping|order|purchase)\b/i, 'Shopping'],
  [/\b(leetcode|backend|frontend|deploy|bug|code|repo|api)\b/i, 'Development'],
  [/\b(work|office|report|presentation)\b/i, 'Work'],
];

const TRAILING_DATE_PREPOSITIONS = /\b(by|before|at|on|within|due|next|this|tomorrow|today|tonight)\b.*$/i;

@Injectable()
export class LocalExtractionService {
  /**
   * Deterministic fast path for simple, single-task English messages with an
   * unambiguous date/time. Returns null whenever the message looks complex
   * enough (multiple tasks, recurrence, references to existing tasks,
   * small talk) that it should go to Gemini instead.
   */
  tryExtract(message: string, referenceDate: Date, timezone: string): ExtractionResponse | null {
    const trimmed = message.trim();
    if (!trimmed) return null;
    if (CONVERSATIONAL_WORDS.test(trimmed)) return null;
    if (MULTI_TASK_SEPARATORS.test(trimmed)) return null;
    if (RECURRENCE_WORDS.test(trimmed)) return null;
    if (REFERENCE_WORDS.test(trimmed)) return null;

    const results = chrono.parse(trimmed, referenceDate, { forwardDate: true });
    if (results.length !== 1) return null;

    const [match] = results;
    const parsedDate = match.start.date();
    if (!match.start.isCertain('hour') && !match.start.isCertain('day')) return null;

    const title = this.extractTitle(trimmed, match.text);
    if (!title) return null;

    const category = this.guessCategory(trimmed);
    const dateStr = this.toLocalDateString(parsedDate);
    const hasTime = match.start.isCertain('hour');

    const operation: ExtractedOperation = {
      intent: 'CREATE_TASK',
      title,
      description: null,
      category,
      priority: /\b(urgent|asap|important|critical)\b/i.test(trimmed) ? 'HIGH' : 'MEDIUM',
      startDate: null,
      startTime: null,
      deadlineDate: dateStr,
      deadlineTime: hasTime ? this.toLocalTimeString(parsedDate) : null,
      estimatedDurationMinutes: null,
      reminderMinutesBefore: [30, 10, 0],
      recurrence: null,
      referencedTaskQuery: null,
      referencedTaskId: null,
      confidence: 0.8,
    };

    return { operations: [operation], needsClarification: false, clarification: null, assistantReply: null };
  }

  private extractTitle(message: string, matchedDateText: string): string | null {
    let title = message.replace(matchedDateText, '').trim();
    title = title.replace(TRAILING_DATE_PREPOSITIONS, '').trim();
    title = title.replace(/^(i (have|need|gotta|got)\s*to|please|can you|remind me to)\s*/i, '').trim();
    title = title.replace(/[.,!]+$/, '').trim();
    if (title.length < 3) return null;
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  private guessCategory(message: string): string {
    for (const [pattern, category] of CATEGORY_KEYWORDS) {
      if (pattern.test(message)) return category;
    }
    return 'Personal';
  }

  private toLocalDateString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private toLocalTimeString(date: Date): string {
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${min}`;
  }
}
