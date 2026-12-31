import type { TaskDto } from '@nudge/shared';
import { taskRepository } from '../db/taskRepository';
import { dayjs } from '../utils/date';

export interface WidgetData {
  todayCount: number;
  todayCompleted: number;
  nextTask: TaskDto | null;
  todayTasks: TaskDto[];
  overdueTasks: TaskDto[];
  upcomingTasks: TaskDto[];
}

/** Widget task handlers run headless (no React tree mounted), but native modules like
 * expo-sqlite still work — so the widget always reflects the same local cache the app uses. */
export async function loadWidgetData(): Promise<WidgetData> {
  const tasks = await taskRepository.list();
  const active = tasks.filter((t) => t.status !== 'CANCELLED');

  const todayTasks = active.filter((t) => t.dueAt && dayjs(t.dueAt).isSame(dayjs(), 'day'));
  const todayCompleted = todayTasks.filter((t) => t.status === 'COMPLETED').length;

  const overdueTasks = active.filter((t) => t.isOverdue);
  const upcomingTasks = active
    .filter((t) => t.dueAt && t.status !== 'COMPLETED' && dayjs(t.dueAt).isAfter(dayjs()))
    .sort((a, b) => dayjs(a.dueAt).diff(dayjs(b.dueAt)));

  return {
    todayCount: todayTasks.length,
    todayCompleted,
    nextTask: upcomingTasks[0] ?? null,
    todayTasks,
    overdueTasks,
    upcomingTasks,
  };
}
