import * as chrono from 'chrono-node';

export interface LocalDraftTask {
  title: string;
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueAt: Date | null;
}

const SKIP_WORDS = /\b(and|then|also|every|daily|each|change|update|reschedule|delete|remove|cancel|complete|completed|done|mark)\b|[,;]/i;
const CONVERSATIONAL = /^(hi|hello|hey|thanks|thank you|how are you)\b/i;

const CATEGORY_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(assignment|exam|homework|submit|project|study|class|college)\b/i, 'Academic'],
  [/\b(meeting|call|client|standup|interview)\b/i, 'Meetings'],
  [/\b(gym|workout|exercise|water|yoga|doctor|walk)\b/i, 'Health'],
  [/\b(pay|fees|bill|invoice|budget|bank)\b/i, 'Finance'],
  [/\b(buy|groceries|shopping|order)\b/i, 'Shopping'],
  [/\b(leetcode|backend|frontend|deploy|bug|code|repo|api)\b/i, 'Development'],
  [/\b(work|office|report|presentation)\b/i, 'Work'],
];

/**
 * Minimal on-device fallback used only while offline, so the user can still
 * jot down a simple task ("call client at 5pm") without connectivity. Complex
 * or ambiguous messages return null and are queued to be processed by the
 * backend's (fully local, no external AI) extraction pipeline once the
 * connection returns.
 */
export function tryLocalExtract(message: string): LocalDraftTask | null {
  const trimmed = message.trim();
  if (!trimmed || CONVERSATIONAL.test(trimmed) || SKIP_WORDS.test(trimmed)) return null;

  const results = chrono.parse(trimmed, new Date(), { forwardDate: true });
  if (results.length !== 1) return null;

  const [match] = results;
  if (!match.start.isCertain('hour') && !match.start.isCertain('day')) return null;

  let title = trimmed.replace(match.text, '').trim();
  title = title.replace(/\b(by|before|at|on|within|due|next|this|tomorrow|today|tonight)\b.*$/i, '').trim();
  title = title.replace(/^(i (have|need|gotta|got)\s*to|please|can you|remind me to)\s*/i, '').trim();
  title = title.replace(/[.,!]+$/, '').trim();
  if (title.length < 3) return null;

  const category = CATEGORY_KEYWORDS.find(([re]) => re.test(trimmed))?.[1] ?? 'Personal';
  const priority = /\b(urgent|asap|important|critical)\b/i.test(trimmed) ? 'HIGH' : 'MEDIUM';

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    category,
    priority,
    dueAt: match.start.date(),
  };
}
