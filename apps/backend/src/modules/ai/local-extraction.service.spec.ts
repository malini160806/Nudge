import { ExtractionResponseSchema } from '@nudge/shared';
import { LocalExtractionService, type RecentMessage } from './local-extraction.service.js';

const NOW = new Date('2026-12-31T09:00:00+05:30');
const TZ = 'Asia/Kolkata';

describe('LocalExtractionService (fully local — no AI)', () => {
  let service: LocalExtractionService;

  beforeEach(() => {
    service = new LocalExtractionService();
  });

  function extract(message: string, recentMessages: RecentMessage[] = []) {
    const result = service.extract(message, NOW, TZ, recentMessages);
    expect(() => ExtractionResponseSchema.parse(result)).not.toThrow();
    return result;
  }

  describe('single-task creation', () => {
    const cases: Array<[string, { category?: string; priority?: 'HIGH' | 'MEDIUM'; hasDeadline?: boolean }]> = [
      ['Submit the assignment by 12pm.', { category: 'Academic', hasDeadline: true }],
      ['Submit the report by 5pm today', { category: 'Academic', hasDeadline: true }],
      ['Call my client in 30 minutes.', { category: 'Meetings', hasDeadline: true }],
      ['Finish my resume before the interview tomorrow.', { hasDeadline: true }],
      ['Pay the electricity bill by 6pm', { category: 'Finance', hasDeadline: true }],
      ['I have an exam on January 15 at 9am.', { category: 'Academic', hasDeadline: true }],
      ['Go to the gym at 6pm', { category: 'Health', hasDeadline: true }],
      ['Deploy the backend by 9pm tonight', { category: 'Development', hasDeadline: true }],
      ['Submit the invoice asap by 4pm', { category: 'Academic', priority: 'HIGH', hasDeadline: true }],
      // These now succeed locally instead of being deferred to an external AI call.
      ['I have to complete my assignment by 12 PM tomorrow.', { category: 'Academic', hasDeadline: true }],
      ['Complete the project before next Friday.', { hasDeadline: true }],
      ['Remind me to drink water in 10 minutes.', { hasDeadline: true }],
      ['Buy groceries sometime', { hasDeadline: false }], // no date at all — still creates an unscheduled task
    ];

    for (const [message, expectations] of cases) {
      it(`extracts a CREATE_TASK from "${message}"`, () => {
        const result = extract(message);
        expect(result.operations).toHaveLength(1);
        const op = result.operations[0];
        expect(['CREATE_TASK', 'CREATE_RECURRING_TASK']).toContain(op.intent);
        expect(op.title).toBeTruthy();
        if (expectations.hasDeadline === false) {
          expect(op.deadlineDate).toBeNull();
        } else {
          expect(op.deadlineDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
        if (expectations.category) expect(op.category).toBe(expectations.category);
        if (expectations.priority) expect(op.priority).toBe(expectations.priority);
      });
    }
  });

  describe('multi-task messages', () => {
    it('splits "and" into two tasks', () => {
      const result = extract('Buy groceries tomorrow and submit my report by 8 PM.');
      expect(result.operations.length).toBeGreaterThanOrEqual(2);
      expect(result.operations.every((op) => op.intent === 'CREATE_TASK')).toBe(true);
    });

    it('splits the three-clause spec example and carries the date forward', () => {
      const result = extract('Tomorrow I need to attend a meeting at 10am, submit my assignment by 2pm and go to the gym at 6pm.');
      expect(result.operations.length).toBe(3);
      for (const op of result.operations) {
        expect(op.deadlineDate).toBe('2027-01-01'); // "tomorrow" relative to NOW, carried to every clause
        expect(op.deadlineTime).toBeTruthy();
      }
    });
  });

  describe('recurring tasks', () => {
    it('parses "every 2 hours" as an hourly-interval recurrence', () => {
      const result = extract('Remind me to drink water every 2 hours.');
      expect(result.operations).toHaveLength(1);
      const op = result.operations[0];
      expect(op.intent).toBe('CREATE_RECURRING_TASK');
      expect(op.recurrence?.frequency).toBe('HOURLY_INTERVAL');
      expect(op.recurrence?.interval).toBe(2);
    });

    it('parses "every morning at 7pm" style daily recurrence with an implied time', () => {
      const result = extract('Remind me to exercise every morning at 6 AM.');
      expect(result.operations).toHaveLength(1);
      const op = result.operations[0];
      expect(op.intent).toBe('CREATE_RECURRING_TASK');
      expect(op.recurrence?.frequency).toBe('DAILY');
      expect(op.deadlineTime).toBe('06:00');
    });

    it('parses "every day at 7pm" recurrence from the product spec', () => {
      const result = extract('Solve 5 LeetCode problems every day at 7pm.');
      const op = result.operations[0];
      expect(op.intent).toBe('CREATE_RECURRING_TASK');
      expect(op.recurrence?.frequency).toBe('DAILY');
      expect(op.deadlineTime).toBe('19:00');
      expect(op.category).toBe('Development');
    });
  });

  describe('reference / update commands', () => {
    it('resolves a bare "Completed" against the most recent prior user message', () => {
      const recent: RecentMessage[] = [{ role: 'USER', content: 'Submit the assignment by 12pm' }];
      const result = extract('Completed', recent);
      const op = result.operations[0];
      expect(op.intent).toBe('COMPLETE_TASK');
      expect(op.referencedTaskQuery).toBeTruthy();
    });

    it('extracts an explicit subject for "mark the assignment as done"', () => {
      const result = extract('Mark the assignment as done');
      const op = result.operations[0];
      expect(op.intent).toBe('COMPLETE_TASK');
      expect(op.referencedTaskQuery).toMatch(/assignment/i);
    });

    it('handles "Delete the meeting task"', () => {
      const result = extract('Delete the meeting task');
      const op = result.operations[0];
      expect(op.intent).toBe('DELETE_TASK');
      expect(op.referencedTaskQuery).toMatch(/meeting/i);
    });

    it('handles "Change it to 2pm" as a reschedule', () => {
      const result = extract('Change it to 2pm');
      const op = result.operations[0];
      expect(op.intent).toBe('RESCHEDULE_TASK');
      expect(op.deadlineTime).toBe('14:00');
    });

    it('handles "Make it high priority"', () => {
      const result = extract('Make it high priority');
      const op = result.operations[0];
      expect(op.intent).toBe('UPDATE_TASK');
      expect(op.priority).toBe('HIGH');
    });

    it('handles a bare reminder adjustment: "Remind me 15 minutes before"', () => {
      const result = extract('Remind me 15 minutes before');
      const op = result.operations[0];
      expect(op.intent).toBe('SET_REMINDER');
      expect(op.reminderMinutesBefore).toEqual([15]);
    });

    it('handles "Remind me about the meeting 15 minutes before" with an explicit subject', () => {
      const result = extract('Remind me about the meeting 15 minutes before.');
      const op = result.operations[0];
      expect(op.intent).toBe('SET_REMINDER');
      expect(op.referencedTaskQuery).toMatch(/meeting/i);
      expect(op.reminderMinutesBefore).toEqual([15]);
    });
  });

  describe('conversational and query messages', () => {
    const greetings = ['Hi', 'Hello', 'Thanks', 'How are you?', 'What can you do?', 'Good morning'];
    for (const message of greetings) {
      it(`answers "${message}" conversationally with no operations`, () => {
        const result = extract(message);
        expect(result.operations).toHaveLength(0);
        expect(result.assistantReply).toBeTruthy();
      });
    }

    const queries = ["What's pending today?", 'Show overdue tasks', 'What should I do next?'];
    for (const message of queries) {
      it(`routes "${message}" to GET_SUMMARY`, () => {
        const result = extract(message);
        expect(result.operations[0].intent).toBe('GET_SUMMARY');
      });
    }
  });

  describe('Tanglish (best-effort, not exhaustive)', () => {
    it('parses a simple Tanglish date/time sentence', () => {
      const result = extract('Naalaiku 10 maniku meeting iruku.');
      const op = result.operations[0];
      expect(op.intent).toBe('CREATE_TASK');
      expect(op.deadlineDate).toBe('2027-01-01');
    });

    it('parses "daily morning" as recurrence', () => {
      const result = extract('Daily morning 7 ku gym poganum.');
      const op = result.operations[0];
      expect(op.intent).toBe('CREATE_RECURRING_TASK');
    });
  });

  describe('robustness across a large, varied corpus (never throws, always schema-valid)', () => {
    const corpus = [
      'compelte asignment by 12pm',
      'subbmit the form before 5pm 2morrow',
      'remind me 2 call mom at 6',
      'gym 2day evning',
      'pls submit assignment by tmrw noon',
      'submit hw by eod',
      'call client asap',
      'finish ppt by eob tmrw',
      'pay emi before 10th',
      'Indha vaaram fees pay pananum',
      'Naan nalaiku doctor ku poganum 11 maniku',
      'Ippo client ku call pannanum',
      'Tonight kulla project mudikanum',
      'I need to pay my college fees before Friday.',
      'Submit the project next Monday.',
      'Complete the HRM backend tonight.',
      '',
      '   ',
      'a',
      'ok',
      '12345',
      'assignment',
      'by 12pm',
      'submit it',
      'URGENT!!! finish now',
      'Submit the assignment by 12:00 PM today, it is very important and critical for my grade.',
      'Submit taxes before April 30th',
      'Renew passport by next Tuesday',
      'Quarterly review on March 3rd at 2pm',
      'Leave for airport in 2 hours',
      'Water the plants in 10 minutes',
      'finish assignment...by 12pm!!',
      'meeting @ 10am tomorrow',
      'Naan evening 5 maniku shopping poganum',
      'Project deadline is tomorrow 11:59pm',
      'Pick a gift for mom before Sunday',
    ];

    for (const message of corpus) {
      it(`never throws and returns schema-valid output for "${message}"`, () => {
        expect(() => extract(message)).not.toThrow();
      });
    }
  });

  it('defaults reminder offsets to 30/10/0 minutes before the deadline', () => {
    const result = extract('Submit the report by 5pm today');
    expect(result.operations[0].reminderMinutesBefore).toEqual([30, 10, 0]);
  });

  it('treats empty or whitespace-only input as unparseable', () => {
    expect(extract('').operations).toHaveLength(0);
    expect(extract('   ').operations).toHaveLength(0);
  });
});
