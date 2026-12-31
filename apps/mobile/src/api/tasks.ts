import { api } from './client';
import type { CreateTaskDto, UpdateTaskDto, TaskDto } from '@nudge/shared';

export type TaskView = 'all' | 'today' | 'tomorrow' | 'upcoming' | 'overdue' | 'completed' | 'high_priority' | 'unscheduled';

export interface TaskFilter {
  view?: TaskView;
  status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  categoryId?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  search?: string;
  pinned?: boolean;
  from?: string;
  to?: string;
}

export const tasksApi = {
  list: (filter: TaskFilter = {}) => api.get<TaskDto[]>('/tasks', filter as Record<string, string>),
  get: (id: string) => api.get<TaskDto>(`/tasks/${id}`),
  create: (dto: CreateTaskDto) => api.post<TaskDto>('/tasks', dto),
  update: (id: string, dto: UpdateTaskDto) => api.patch<TaskDto>(`/tasks/${id}`, dto),
  complete: (id: string) => api.post<TaskDto>(`/tasks/${id}/complete`),
  pin: (id: string, isPinned: boolean) => api.patch<TaskDto>(`/tasks/${id}/pin`, { isPinned }),
  remove: (id: string) => api.delete<void>(`/tasks/${id}`),
  addSubtask: (id: string, title: string) => api.post<TaskDto>(`/tasks/${id}/subtasks`, { title }),
  updateSubtask: (id: string, subtaskId: string, data: { title?: string; isCompleted?: boolean }) =>
    api.patch<TaskDto>(`/tasks/${id}/subtasks/${subtaskId}`, data),
  removeSubtask: (id: string, subtaskId: string) => api.delete<TaskDto>(`/tasks/${id}/subtasks/${subtaskId}`),
};

export const categoriesApi = {
  list: () => api.get<Array<{ id: string; name: string; color: string | null; icon: string | null; isDefault: boolean }>>('/categories'),
  create: (name: string, color?: string, icon?: string) => api.post('/categories', { name, color, icon }),
};
