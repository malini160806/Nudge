import type { TaskDto } from '@nudge/shared';
import { dayjs } from './date';
import type { TaskView } from '../api/tasks';

export function applyTaskView(tasks: TaskDto[], view: TaskView): TaskDto[] {
  switch (view) {
    case 'today':
      return tasks.filter((t) => t.dueAt && dayjs(t.dueAt).isToday() && t.status !== 'CANCELLED');
    case 'tomorrow':
      return tasks.filter((t) => t.dueAt && dayjs(t.dueAt).isTomorrow() && t.status !== 'CANCELLED');
    case 'upcoming':
      return tasks.filter((t) => t.dueAt && dayjs(t.dueAt).isAfter(dayjs()) && t.status !== 'COMPLETED' && t.status !== 'CANCELLED');
    case 'overdue':
      return tasks.filter((t) => t.isOverdue);
    case 'completed':
      return tasks.filter((t) => t.status === 'COMPLETED');
    case 'high_priority':
      return tasks.filter((t) => (t.priority === 'HIGH' || t.priority === 'URGENT') && t.status !== 'COMPLETED' && t.status !== 'CANCELLED');
    case 'unscheduled':
      return tasks.filter((t) => !t.dueAt && t.status !== 'COMPLETED' && t.status !== 'CANCELLED');
    case 'all':
    default:
      return tasks.filter((t) => t.status !== 'CANCELLED');
  }
}
