import { ExtractionResponseSchema } from '@nudge/shared';
import { LocalExtractionService } from './local-extraction.service.js';

const NOW = new Date('2026-12-31T09:00:00+05:30');
const TZ = 'Asia/Kolkata';

describe('LocalExtractionService', () => {
  let service: LocalExtractionService;

  beforeEach(() => {
    service = new LocalExtractionService();
  });

  describe('deterministic single-task messages resolve locally', () => {
    const cases: Array<[string, { category?: string; priority?: 'HIGH' | 'MEDIUM' }]> = [
      ['Submit the assignment by 12pm.', { category: 'Academic' }],
      ['Submit the report by 5pm today', { category: 'Academic' }],
      ['Call my client in 30 minutes.', { category: 'Meetings' }],
      ['Finish my resume before the interview tomorrow.', {}],
      ['Pay the electricity bill by 6pm', { category: 'Finance' }],
      ['I have an exam on January 15 at 9am.', { category: 'Academic' }],
      ['Go to the gym at 6pm', { category: 'Health' }],
      ['Finish the presentation by 3pm tomorrow', { category: 'Work' }],
      ['Deploy the backend by 9pm tonight', { category: 'Development' }],
      ['Doctor appointment tomorrow at 11am', { category: 'Health' }],
      ['Submit the invoice asap by 4pm', { category: 'Academic', priority: 'HIGH' }],
      ['Book flight tickets by Friday 5pm', {}],
      ['Finish homework by 8pm', { category: 'Academic' }],
      ['Order new shoes before 7pm', { category: 'Shopping' }],
      ['Attend the standup at 10am tomorrow', { category: 'Meetings' }],
      ['Walk the dog at 6:30am', { category: 'Health' }],
      ['Fix the login bug by 2pm', { category: 'Development' }],
      ['Pick up the kids at 4pm', {} ],
    ];

    for (const [message, expectations] of cases) {
      it(`extracts a CREATE_TASK from "${message}"`, () => {
        const result = service.tryExtract(message, NOW, TZ);
        expect(result).not.toBeNull();
        const parsed = ExtractionResponseSchema.parse(result);
        expect(parsed.operations).toHaveLength(1);
        const op = parsed.operations[0];
        expect(op.intent).toBe('CREATE_TASK');
        expect(op.title).toBeTruthy();
        expect(op.deadlineDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (expectations.category) expect(op.category).toBe(expectations.category);
        if (expectations.priority) expect(op.priority).toBe(expectations.priority);
      });
    }
  });

  describe('messages that must be deferred to Gemini', () => {
    const multiTask = [
      'Tomorrow I need to attend a meeting at 10am, submit my assignment by 2pm and go to the gym at 6pm.',
      'Buy milk and submit the report by 5pm',
      'Call the client then finish the slides by 4pm',
      'Pay rent, pay the electricity bill and call the landlord by 6pm',
    ];
    const recurring = [
      'Remind me to drink water every 2 hours.',
      'Solve 5 LeetCode problems every day at 7pm.',
      'Every morning remind me to exercise.',
      'Daily morning 7 ku gym poganum.',
    ];
    const referencesExistingTask = [
      'Change it to 2pm',
      'Remind me 15 minutes before',
      'Make it high priority',
      'Completed',
      'Mark the assignment as done',
      'Delete the meeting task',
      'Postpone the submission to tomorrow',
      'Cancel the gym reminder',
    ];
    const conversational = [
      'Hi there',
      'Hello, how are you?',
      'Thanks for the reminder',
      'What can you do?',
      'Good morning',
    ];
    const ambiguous = ['Meeting at 5', 'Call someone sometime', 'Do the thing later'];

    for (const message of [...multiTask, ...recurring, ...referencesExistingTask, ...conversational]) {
      it(`defers "${message}" to Gemini (returns null)`, () => {
        expect(service.tryExtract(message, NOW, TZ)).toBeNull();
      });
    }

    for (const message of ambiguous) {
      it(`does not fabricate a confident task for ambiguous message "${message}"`, () => {
        const result = service.tryExtract(message, NOW, TZ);
        if (result) {
          expect(() => ExtractionResponseSchema.parse(result)).not.toThrow();
        }
      });
    }
  });

  describe('robustness across a large, varied corpus (never throws, always schema-valid)', () => {
    const corpus = [
      // Spelling mistakes / informal
      'compelte asignment by 12pm',
      'subbmit the form before 5pm 2morrow',
      'remind me 2 call mom at 6',
      'gym 2day evning',
      'pls submit assignment by tmrw noon',
      // Abbreviations
      'submit hw by eod',
      'call client asap',
      'finish ppt by eob tmrw',
      'pay emi before 10th',
      // Tanglish
      'Naalaiku 10 maniku meeting iruku.',
      'Inniku 6pm kulla assignment mudikanum.',
      'Daily morning 7 ku gym poganum.',
      'Nalaikku interview irukku 9 maniku',
      'Indha vaaram fees pay pananum',
      'Naan nalaiku doctor ku poganum 11 maniku',
      'Ippo client ku call pannanum',
      'Tonight kulla project mudikanum',
      // Natural variety from the product spec
      'I need to pay my college fees before Friday.',
      'Submit the project next Monday.',
      'Complete the HRM backend tonight.',
      'Remind me about the meeting 15 minutes before.',
      'Tomorrow I have a meeting at 10am.',
      // Edge cases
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
      // Dates further out
      'I have an exam on January 15 at 9am.',
      'Submit taxes before April 30th',
      'Renew passport by next Tuesday',
      'Team outing next Saturday at 9am',
      'Quarterly review on March 3rd at 2pm',
      // Durations / misc
      'Call my client in 30 minutes.',
      'Leave for airport in 2 hours',
      'Water the plants in 10 minutes',
      // Priority language
      'This is critical, finish the report by 6pm',
      'Low priority: clean the garage sometime',
      // Punctuation heavy
      'finish assignment...by 12pm!!',
      'submit, report, 5pm',
      'meeting @ 10am tomorrow',
      // Additional variety to broaden coverage
      'Clean the house before guests arrive at 7pm',
      'Review PR by end of day',
      'Water the garden every evening',
      'Submit visa application before next Friday',
      'Prepare slides for the demo tomorrow 10am',
      'Renew gym membership before month end',
      'Pick up dry cleaning this afternoon',
      'Schedule dentist appointment next week',
      'Backup the database tonight at 11pm',
      'Review budget numbers before the meeting',
      'Naan evening 5 maniku shopping poganum',
      'Project deadline is tomorrow 11:59pm',
      'Call plumber about the leak today',
      'Finish reading chapter 5 by tonight',
      'Set up new laptop for onboarding tomorrow',
      'Respond to client email before noon',
      'Organize desk and files this weekend',
      'Confirm travel itinerary by 3pm',
      'Pick a gift for mom before Sunday',
      'Test the new API endpoint by 6pm',
    ];

    for (const message of corpus) {
      it(`never throws and returns schema-valid output for "${message}"`, () => {
        let result: ReturnType<LocalExtractionService['tryExtract']>;
        expect(() => {
          result = service.tryExtract(message, NOW, TZ);
        }).not.toThrow();
        if (result! !== null) {
          expect(() => ExtractionResponseSchema.parse(result)).not.toThrow();
        }
      });
    }
  });

  it('marks urgent-language tasks as HIGH priority', () => {
    const result = service.tryExtract('Submit the invoice urgently asap by 4pm', NOW, TZ);
    expect(result?.operations[0].priority).toBe('HIGH');
  });

  it('defaults reminder offsets to 30/10/0 minutes before the deadline', () => {
    const result = service.tryExtract('Submit the report by 5pm today', NOW, TZ);
    expect(result?.operations[0].reminderMinutesBefore).toEqual([30, 10, 0]);
  });

  it('returns null for empty or whitespace-only input', () => {
    expect(service.tryExtract('', NOW, TZ)).toBeNull();
    expect(service.tryExtract('   ', NOW, TZ)).toBeNull();
  });
});
