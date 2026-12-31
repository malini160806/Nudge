import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isTomorrow from 'dayjs/plugin/isTomorrow';
import isBetween from 'dayjs/plugin/isBetween';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(isToday);
dayjs.extend(isTomorrow);
dayjs.extend(isBetween);
dayjs.extend(relativeTime);

export { dayjs };

export function formatTaskTime(iso: string | null): string {
  if (!iso) return '';
  const d = dayjs(iso);
  if (d.isToday()) return `Today, ${d.format('h:mm A')}`;
  if (d.isTomorrow()) return `Tomorrow, ${d.format('h:mm A')}`;
  return d.format('MMM D, h:mm A');
}

export function remainingLabel(iso: string | null): string | null {
  if (!iso) return null;
  const diffMs = dayjs(iso).diff(dayjs());
  if (diffMs <= 0) return 'Overdue';
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 60) return `${minutes} min remaining`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr remaining`;
  return dayjs().to(dayjs(iso));
}
