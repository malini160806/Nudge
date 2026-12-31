import { fromZonedTime } from 'date-fns-tz';

/** Combines a local "YYYY-MM-DD" date and "HH:mm" time into a UTC Date, resolved in `timezone`. */
export function combineLocalDateTime(date: string | null | undefined, time: string | null | undefined, timezone: string): Date | null {
  if (!date) return null;
  const wallClock = `${date}T${time ?? '09:00'}:00`;
  return fromZonedTime(wallClock, timezone);
}

export function todayLocalDateString(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
