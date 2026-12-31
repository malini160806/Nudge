import { useMemo } from 'react';
import type { TaskDto } from '@nudge/shared';
import { useTasksQuery } from './useTasks';
import { dayjs } from '../utils/date';

export interface DashboardData {
  todayTasks: TaskDto[];
  completedToday: number;
  pendingToday: number;
  progressPercent: number;
  overdueTasks: TaskDto[];
  highPriorityTasks: TaskDto[];
  upcomingDeadlines: TaskDto[];
  nextTask: TaskDto | null;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
}

export function useDashboard() {
  const { data: tasks = [], isLoading, refetch } = useTasksQuery();

  const dashboard = useMemo<DashboardData>(() => {
    const active = tasks.filter((t) => t.status !== 'CANCELLED');
    const todayTasks = active.filter((t) => t.dueAt && dayjs(t.dueAt).isSame(dayjs(), 'day'));
    const completedToday = todayTasks.filter((t) => t.status === 'COMPLETED').length;
    const pendingToday = todayTasks.length - completedToday;
    const progressPercent = todayTasks.length ? Math.round((completedToday / todayTasks.length) * 100) : 0;

    const overdueTasks = active.filter((t) => t.isOverdue);
    const highPriorityTasks = active.filter((t) => (t.priority === 'HIGH' || t.priority === 'URGENT') && t.status !== 'COMPLETED');
    const upcomingDeadlines = active
      .filter((t) => t.dueAt && t.status !== 'COMPLETED' && dayjs(t.dueAt).isAfter(dayjs()))
      .sort((a, b) => dayjs(a.dueAt).diff(dayjs(b.dueAt)))
      .slice(0, 10);

    const nextTask = upcomingDeadlines[0] ?? null;
    const completedTasks = active.filter((t) => t.status === 'COMPLETED').length;

    return {
      todayTasks,
      completedToday,
      pendingToday,
      progressPercent,
      overdueTasks,
      highPriorityTasks,
      upcomingDeadlines,
      nextTask,
      totalTasks: active.length,
      completedTasks,
      pendingTasks: active.length - completedTasks,
    };
  }, [tasks]);

  return { ...dashboard, isLoading, refetch };
}
