import { Injectable } from '@nestjs/common';
import * as chrono from 'chrono-node';
import type { ExtractedOperation, ExtractionResponse, RecurrenceFrequency } from '@nudge/shared';

export interface RecentMessage {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

type Recurrence = NonNullable<ExtractedOperation['recurrence']>;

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
const PRIORITY_PATTERN = /\b(urgent|asap|important|critical)\b/i;
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const CONVERSATIONAL_REPLIES: Array<[RegExp, string]> = [
  [/^(hi|hello|hey)[\s!.]*$/i, 'Hey! What would you like to get done today?'],
  [/^(thanks|thank you)[\s!.]*$/i, "You're welcome!"],
  [/^how are you\b/i, "Doing well and ready to help — what's on your list?"],
  [/^what can you do\b/i, 'I can create, update, complete and remind you about tasks — just tell me what you need in plain English.'],
  [/^good morning\b/i, "Good morning! Want a summary of today's tasks?"],
  [/^good night\b/i, "Good night! I'll keep your reminders running."],
];

const SUMMARY_QUERY = /\b(what'?s pending|pending today|what should i do( next)?|show (me )?(my )?(overdue|completed|pending) tasks|overdue tasks|my tasks|show (me )?tasks)\b/i;

// Tanglish → English normalization for the handful of patterns the product spec calls
// out explicitly. This is a best-effort word-substitution layer, not real code-mixed
// language understanding — it covers common date/time/recurrence markers so chrono-node
// and the rest of this pipeline can take over, but arbitrary Tanglish phrasing will still
// fall through to the generic "couldn't understand" reply.
const TANGLISH_SUBSTITUTIONS: Array<[RegExp, string]> = [
  [/\bnaa?la?iku\b/gi, 'tomorrow'],
  [/\binniku\b/gi, 'today'],
  [/\bindha\s+(vaaram|varam)\b/gi, 'this week'],
  [/\b(\d{1,2})\s*maniku\b/gi, 'at $1'],
  [/\bkulla\b/gi, 'by'],
  [/\bku\b/gi, 'at'],
  [/\b(iruku|irukku|irukkanum)\b/gi, ''],
  [/\b(mudikanum|mudikkanum)\b/gi, 'finish'],
  [/\b(poganum|poganum)\b/gi, 'go'],
  [/\b(pannanum|pananum)\b/gi, 'do'],
  [/\bdaily morning\b/gi, 'every morning'],
];

function normalizeTanglish(text: string): string {
  let out = text;
  for (const [pattern, replacement] of TANGLISH_SUBSTITUTIONS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ').trim();
}

interface SingleTaskResult {
  operation: ExtractedOperation;
  /** The calendar date actually resolved for this segment, so a later segment in a
   * multi-task sentence that only mentions a time ("...and submit it by 2pm") can
   * inherit the day the first segment resolved ("Tomorrow I have a meeting at 10am"). */
  resolvedDate: Date | null;
  hasCertainDay: boolean;
}

@Injectable()
export class LocalExtractionService {
  /**
   * Deterministic, fully local natural-language extraction — no external AI call.
   * Always returns a usable ExtractionResponse; only truly empty/unparseable input
   * falls back to assistantReply asking the user to rephrase.
   */
  extract(message: string, referenceDate: Date, timezone: string, recentMessages: RecentMessage[] = []): ExtractionResponse {
    const trimmed = message.trim();
    if (!trimmed) return this.fallback();

    for (const [pattern, reply] of CONVERSATIONAL_REPLIES) {
      if (pattern.test(trimmed)) {
        return { operations: [], needsClarification: false, clarification: null, assistantReply: reply };
      }
    }

    if (SUMMARY_QUERY.test(trimmed)) {
      return {
        operations: [{ ...EMPTY_OPERATION, intent: 'GET_SUMMARY', confidence: 0.9 }],
        needsClarification: false,
        clarification: null,
        assistantReply: null,
      };
    }

    const referenceOp = this.tryReferenceCommand(trimmed, recentMessages);
    if (referenceOp) {
      return { operations: [referenceOp], needsClarification: false, clarification: null, assistantReply: null };
    }

    const multiTask = this.trySplitMultiTask(trimmed, referenceDate);
    if (multiTask) {
      return { operations: multiTask, needsClarification: false, clarification: null, assistantReply: null };
    }

    const recurring = this.tryRecurringTask(trimmed, referenceDate);
    if (recurring) {
      return { operations: [recurring], needsClarification: false, clarification: null, assistantReply: null };
    }

    const single = this.extractSingleTask(trimmed, referenceDate);
    if (single) {
      return { operations: [single.operation], needsClarification: false, clarification: null, assistantReply: null };
    }

    return this.fallback();
  }

  private fallback(): ExtractionResponse {
    return {
      operations: [],
      needsClarification: false,
      clarification: null,
      assistantReply: "Sorry, I couldn't quite understand that. Could you rephrase it?",
    };
  }

  // ───────────────────────────── Reference / update commands ─────────────────────────────

  private tryReferenceCommand(trimmed: string, recentMessages: RecentMessage[]): ExtractedOperation | null {
    const recentQuery = this.lastUserTopicGuess(recentMessages);

    // Bare completion: "Completed", "Done", "Finished"
    if (/^(completed|done|finished)[.!]?$/i.test(trimmed)) {
      return { ...EMPTY_OPERATION, intent: 'COMPLETE_TASK', referencedTaskQuery: recentQuery, confidence: 0.6 };
    }

    // "mark <task> as done/complete" / "mark <task> complete" / "mark it as done"
    let m = trimmed.match(/^mark\s+(.+?)\s+as\s+(done|complete|completed)[.!]?$/i) ?? trimmed.match(/^mark\s+(.+?)\s+(done|complete|completed)[.!]?$/i);
    if (m) {
      const subject = m[1].trim();
      const isPronoun = /^(it|this|that)$/i.test(subject);
      return { ...EMPTY_OPERATION, intent: 'COMPLETE_TASK', referencedTaskQuery: isPronoun ? recentQuery : subject, confidence: isPronoun ? 0.6 : 0.9 };
    }

    // "delete/remove/cancel <task>"
    m = trimmed.match(/^(delete|remove|cancel)\s+(the\s+)?(.+?)[.!]?$/i);
    if (m) {
      const subject = m[3].replace(/\b(task|reminder)\b/gi, '').trim();
      const isPronoun = /^(it|this|that)$/i.test(subject);
      return { ...EMPTY_OPERATION, intent: 'DELETE_TASK', referencedTaskQuery: isPronoun || !subject ? recentQuery : subject, confidence: isPronoun ? 0.6 : 0.9 };
    }

    // "change/update/reschedule/postpone it to <new time>"
    m = trimmed.match(/^(change|update|reschedule|postpone)\s+(it|this|that)?\s*(to|till|until)?\s*(.+)$/i);
    if (m) {
      const remainder = m[4];
      const parsed = chrono.parse(remainder, new Date(), { forwardDate: true });
      if (parsed.length) {
        const date = parsed[0].start.date();
        return {
          ...EMPTY_OPERATION,
          intent: 'RESCHEDULE_TASK',
          referencedTaskQuery: recentQuery,
          deadlineDate: this.toLocalDateString(date),
          deadlineTime: parsed[0].start.isCertain('hour') ? this.toLocalTimeString(date) : null,
          confidence: 0.6,
        };
      }
    }

    // "make it high priority" / "this is urgent" / bare "high priority"
    m = trimmed.match(/\b(high|medium|low|urgent)\s*priority\b/i);
    if (m && /\b(make|set|mark|this is|it'?s)\b/i.test(trimmed)) {
      const word = m[1].toLowerCase();
      const priority = word === 'urgent' ? 'URGENT' : (word.toUpperCase() as 'HIGH' | 'MEDIUM' | 'LOW');
      return { ...EMPTY_OPERATION, intent: 'UPDATE_TASK', referencedTaskQuery: recentQuery, priority, confidence: 0.6 };
    }

    // Bare reminder adjustment: "remind me 15 minutes before" (no new action named)
    m = trimmed.match(/^remind me\s+(\d+)\s*(minutes?|mins?|hours?)\s*before[.!]?$/i);
    if (m) {
      const amount = parseInt(m[1], 10);
      const minutes = /hour/i.test(m[2]) ? amount * 60 : amount;
      return { ...EMPTY_OPERATION, intent: 'SET_REMINDER', referencedTaskQuery: recentQuery, reminderMinutesBefore: [minutes], confidence: 0.6 };
    }

    // "remind me about <existing task> <N> minutes before"
    m = trimmed.match(/^remind me about\s+(.+?)\s+(\d+)\s*(minutes?|mins?|hours?)\s*before[.!]?$/i);
    if (m) {
      const amount = parseInt(m[2], 10);
      const minutes = /hour/i.test(m[3]) ? amount * 60 : amount;
      return { ...EMPTY_OPERATION, intent: 'SET_REMINDER', referencedTaskQuery: m[1].trim(), reminderMinutesBefore: [minutes], confidence: 0.85 };
    }

    return null;
  }

  /** Best-effort guess at what the user was just talking about, used when a
   * follow-up message references "it"/"this" with no AI conversation memory. */
  private lastUserTopicGuess(recentMessages: RecentMessage[]): string | null {
    for (let i = recentMessages.length - 1; i >= 0; i--) {
      const msg = recentMessages[i];
      if (msg.role !== 'USER') continue;
      const title = this.extractTitle(normalizeTanglish(msg.content), '');
      return title ?? msg.content.trim().slice(0, 60);
    }
    return null;
  }

  // ───────────────────────────── Multi-task ─────────────────────────────

  private trySplitMultiTask(trimmed: string, referenceDate: Date): ExtractedOperation[] | null {
    const candidates = trimmed
      .split(/\s*;\s*|\s+and\s+|\s+then\s+|,\s+(?=[a-z])/i)
      .map((s) => s.trim())
      .filter(Boolean);
    if (candidates.length < 2) return null;

    const operations: ExtractedOperation[] = [];
    let carryDate: Date | null = null;

    for (const candidate of candidates) {
      const refDate = carryDate ?? referenceDate;
      const result = this.extractSingleTask(candidate, refDate);
      if (!result) return null; // one segment didn't parse — bail out and treat the whole message as one task instead

      operations.push(result.operation);
      if (result.hasCertainDay) carryDate = result.resolvedDate;
    }

    return operations.length >= 2 ? operations.slice(0, 10) : null;
  }

  // ───────────────────────────── Recurrence ─────────────────────────────

  private tryRecurringTask(trimmed: string, referenceDate: Date): ExtractedOperation | null {
    const normalized = normalizeTanglish(trimmed);
    let recurrence: Recurrence | null = null;
    let impliedHour: number | undefined;
    let stripped = normalized;

    let m = normalized.match(/\bevery\s+(\d+)\s*hours?\b/i);
    if (m) {
      recurrence = { frequency: 'HOURLY_INTERVAL' as RecurrenceFrequency, interval: parseInt(m[1], 10) };
      stripped = normalized.replace(m[0], '').trim();
    } else if (/\b(daily|every\s*day|everyday)\b/i.test(normalized)) {
      recurrence = { frequency: 'DAILY' as RecurrenceFrequency, interval: 1 };
      stripped = normalized.replace(/\b(daily|every\s*day|everyday)\b/i, '').trim();
    } else if (/\bevery\s*morning\b/i.test(normalized)) {
      recurrence = { frequency: 'DAILY' as RecurrenceFrequency, interval: 1 };
      impliedHour = 7;
      stripped = normalized.replace(/\bevery\s*morning\b/i, '').trim();
    } else if (/\bevery\s*(night|evening)\b/i.test(normalized)) {
      recurrence = { frequency: 'DAILY' as RecurrenceFrequency, interval: 1 };
      impliedHour = 20;
      stripped = normalized.replace(/\bevery\s*(night|evening)\b/i, '').trim();
    } else if ((m = normalized.match(new RegExp(`\\bevery\\s+(${WEEKDAYS.join('|')})\\b`, 'i')))) {
      recurrence = { frequency: 'WEEKLY' as RecurrenceFrequency, interval: 1, byWeekday: [WEEKDAYS.indexOf(m[1].toLowerCase())] };
      stripped = normalized.replace(m[0], '').trim();
    } else if (/\b(weekly|every\s*week)\b/i.test(normalized)) {
      recurrence = { frequency: 'WEEKLY' as RecurrenceFrequency, interval: 1 };
      stripped = normalized.replace(/\b(weekly|every\s*week)\b/i, '').trim();
    } else if (/\b(monthly|every\s*month)\b/i.test(normalized)) {
      recurrence = { frequency: 'MONTHLY' as RecurrenceFrequency, interval: 1 };
      stripped = normalized.replace(/\b(monthly|every\s*month)\b/i, '').trim();
    }

    if (!recurrence) return null;

    const parsed = chrono.parse(stripped, referenceDate, { forwardDate: true });
    let deadlineTime: string | null = null;
    let matchedText = '';
    if (parsed.length && parsed[0].start.isCertain('hour')) {
      deadlineTime = this.toLocalTimeString(parsed[0].start.date());
      matchedText = parsed[0].text;
    } else if (impliedHour !== undefined) {
      deadlineTime = `${String(impliedHour).padStart(2, '0')}:00`;
    }

    // Already consumed the time (deadlineTime/matchedText) and the recurrence phrase
    // (stripped) above, so a stray leading digit or "at" from Tanglish word-order
    // translation ("7 at gym") shouldn't trigger extractTitle's English-oriented
    // trailing-preposition cut, which would otherwise truncate the real title.
    const titleSource = (matchedText ? stripped.replace(matchedText, '') : stripped)
      .replace(/^\d{1,2}\s*/, '')
      .replace(/\bat\b/gi, '')
      .trim();
    const title = this.extractTitle(titleSource);
    if (!title) return null;

    return {
      ...EMPTY_OPERATION,
      intent: 'CREATE_RECURRING_TASK',
      title,
      category: this.guessCategory(normalized),
      priority: PRIORITY_PATTERN.test(normalized) ? 'HIGH' : 'MEDIUM',
      deadlineTime,
      reminderMinutesBefore: deadlineTime ? [10] : [],
      recurrence,
      confidence: 0.75,
    };
  }

  // ───────────────────────────── Single task ─────────────────────────────

  private extractSingleTask(message: string, referenceDate: Date): SingleTaskResult | null {
    const normalized = normalizeTanglish(message);
    const results = chrono.parse(normalized, referenceDate, { forwardDate: true });

    let dateStr: string | null = null;
    let timeStr: string | null = null;
    let resolvedDate: Date | null = null;
    let hasCertainDay = false;
    const matchedTexts: string[] = [];

    if (results.length >= 1) {
      // chrono-node doesn't always merge a date word and a separate time word into one
      // match — "Tomorrow I need to attend a meeting at 10am" comes back as TWO matches,
      // "Tomorrow" (day, no hour) and "at 10am" (hour, resolved against today's date, not
      // tomorrow's). Build the real result by taking whichever match has a day component
      // and whichever has an hour component and merging them, rather than only looking at
      // the first match. (isCertain('day') is also unreliable for relative expressions
      // like "tomorrow"/"next Friday" — it's false even though chrono fully resolved a
      // date — so any match is accepted as a day source if none more specific is found.)
      let dayDate: Date | null = null;
      let hourParts: { hour: number; minute: number } | null = null;

      for (const match of results) {
        const d = match.start.date();
        if (!dayDate) {
          dayDate = d;
          matchedTexts.push(match.text);
        }
        if (!hourParts && match.start.isCertain('hour')) {
          hourParts = { hour: d.getHours(), minute: d.getMinutes() };
          if (!matchedTexts.includes(match.text)) matchedTexts.push(match.text);
        }
      }

      if (dayDate) {
        resolvedDate = hourParts ? new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), hourParts.hour, hourParts.minute) : dayDate;
        hasCertainDay = true;
        dateStr = this.toLocalDateString(resolvedDate);
        timeStr = hourParts ? this.toLocalTimeString(resolvedDate) : null;
      }
    }

    const title = this.extractTitle(normalized, matchedTexts);
    if (!title) return null;

    const operation: ExtractedOperation = {
      ...EMPTY_OPERATION,
      title,
      category: this.guessCategory(normalized),
      priority: PRIORITY_PATTERN.test(normalized) ? 'HIGH' : 'MEDIUM',
      deadlineDate: dateStr,
      deadlineTime: timeStr,
      reminderMinutesBefore: dateStr ? [30, 10, 0] : [],
      confidence: dateStr ? 0.8 : 0.55,
    };

    return { operation, resolvedDate, hasCertainDay };
  }

  private extractTitle(message: string, matchedDateText: string | string[] = ''): string | null {
    let title = message;
    for (const text of Array.isArray(matchedDateText) ? matchedDateText : [matchedDateText]) {
      if (text) title = title.replace(text, '').trim();
    }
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

const EMPTY_OPERATION: ExtractedOperation = {
  intent: 'CREATE_TASK',
  title: null,
  description: null,
  category: null,
  priority: null,
  startDate: null,
  startTime: null,
  deadlineDate: null,
  deadlineTime: null,
  estimatedDurationMinutes: null,
  reminderMinutesBefore: [],
  recurrence: null,
  referencedTaskQuery: null,
  referencedTaskId: null,
  confidence: 0.5,
};
