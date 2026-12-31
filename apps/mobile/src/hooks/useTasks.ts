import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TaskDto, CreateTaskDto, UpdateTaskDto } from '@nudge/shared';
import { taskRepository } from '../db/taskRepository';
import { syncQueueRepository } from '../db/syncQueueRepository';
import { tasksApi } from '../api/tasks';
import { syncTaskNotifications, cancelAllTaskNotifications } from '../notifications/scheduler';
import { runSync } from '../offline/syncManager';
import { useAuthStore } from '../store/authStore';
import { refreshAllWidgets } from '../widgets/refreshWidgets';

export const TASKS_QUERY_KEY = ['tasks'];

function onTasksChanged(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
  refreshAllWidgets().catch(() => undefined);
}

export function useTasksQuery() {
  return useQuery({
    queryKey: TASKS_QUERY_KEY,
    queryFn: () => taskRepository.list(),
    staleTime: 0,
  });
}

export function useTaskQuery(id: string | undefined) {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => (id ? taskRepository.get(id) : null),
    enabled: !!id,
  });
}

function nowIso() {
  return new Date().toISOString();
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  const timezone = useAuthStore((s) => s.timezone);

  return useMutation({
    mutationFn: async (input: Omit<CreateTaskDto, 'id' | 'idempotencyKey' | 'timezone'>) => {
      const id = crypto.randomUUID();
      const draft: TaskDto = {
        id,
        userId: '',
        title: input.title,
        description: input.description ?? null,
        categoryId: input.categoryId ?? null,
        category: input.categoryName ? { id: '', name: input.categoryName, color: null } : null,
        priority: input.priority ?? 'MEDIUM',
        status: 'PENDING',
        startAt: input.startAt ?? null,
        dueAt: input.dueAt ?? null,
        timezone,
        completedAt: null,
        estimatedDuration: input.estimatedDuration ?? null,
        sourceMessageId: null,
        recurrenceRuleId: null,
        isPinned: false,
        isOverdue: false,
        reminders: [],
        subtasks: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };

      await taskRepository.upsert(draft);
      if (draft.dueAt) await syncTaskNotifications(draft);

      const dto: CreateTaskDto = { ...input, id, timezone, idempotencyKey: id };
      await syncQueueRepository.enqueue({
        idempotencyKey: id,
        entityType: 'TASK',
        operationType: 'CREATE',
        entityId: id,
        payload: dto as unknown as Record<string, unknown>,
        clientTimestamp: nowIso(),
      });

      runSync().catch(() => undefined);
      return draft;
    },
    onSuccess: () => onTasksChanged(queryClient),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, dto }: { id: string; dto: UpdateTaskDto }) => {
      const existing = await taskRepository.get(id);
      if (!existing) throw new Error('Task not found locally');

      const updated: TaskDto = { ...existing, ...dto, updatedAt: nowIso() } as TaskDto;
      await taskRepository.upsert(updated);
      await syncTaskNotifications(updated);

      const idempotencyKey = crypto.randomUUID();
      await syncQueueRepository.enqueue({
        idempotencyKey,
        entityType: 'TASK',
        operationType: 'UPDATE',
        entityId: id,
        payload: dto as unknown as Record<string, unknown>,
        clientTimestamp: nowIso(),
      });

      runSync().catch(() => undefined);
      return updated;
    },
    onSuccess: () => onTasksChanged(queryClient),
  });
}

export function useCompleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const existing = await taskRepository.get(id);
      if (!existing) throw new Error('Task not found locally');

      await cancelAllTaskNotifications(existing);
      const updated: TaskDto = { ...existing, status: 'COMPLETED', completedAt: nowIso(), updatedAt: nowIso() };
      await taskRepository.upsert(updated);

      const idempotencyKey = crypto.randomUUID();
      await syncQueueRepository.enqueue({
        idempotencyKey,
        entityType: 'TASK',
        operationType: 'COMPLETE',
        entityId: id,
        payload: {},
        clientTimestamp: nowIso(),
      });

      tasksApi.complete(id).catch(() => undefined);
      return updated;
    },
    onSuccess: () => onTasksChanged(queryClient),
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const existing = await taskRepository.get(id);
      if (existing) await cancelAllTaskNotifications(existing);
      await taskRepository.remove(id);

      const idempotencyKey = crypto.randomUUID();
      await syncQueueRepository.enqueue({
        idempotencyKey,
        entityType: 'TASK',
        operationType: 'DELETE',
        entityId: id,
        payload: {},
        clientTimestamp: nowIso(),
      });

      tasksApi.remove(id).catch(() => undefined);
    },
    onSuccess: () => onTasksChanged(queryClient),
  });
}

export function usePinTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isPinned }: { id: string; isPinned: boolean }) => {
      const existing = await taskRepository.get(id);
      if (!existing) throw new Error('Task not found locally');
      await taskRepository.upsert({ ...existing, isPinned });
      tasksApi.pin(id, isPinned).catch(() => undefined);
    },
    onSuccess: () => onTasksChanged(queryClient),
  });
}
