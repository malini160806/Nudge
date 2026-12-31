import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import type { ChatRequest } from '@nudge/shared';
import { chatApi, type ChatMessageDto } from '../api/chat';
import { chatRepository } from '../db/chatRepository';
import { syncQueueRepository } from '../db/syncQueueRepository';
import { taskRepository } from '../db/taskRepository';
import { tasksApi } from '../api/tasks';
import { syncTaskNotifications } from '../notifications/scheduler';
import { tryLocalExtract } from '../offline/localExtraction';
import { offlineStubId } from '../offline/offlineStub';
import { useAuthStore } from '../store/authStore';
import { TASKS_QUERY_KEY } from './useTasks';

async function refreshTaskFromServer(taskId: string) {
  try {
    const task = await tasksApi.get(taskId);
    await taskRepository.upsert(task);
    if (task.dueAt && task.status !== 'COMPLETED') await syncTaskNotifications(task);
  } catch {
    // Offline or not found yet — will reconcile on next sync.
  }
}

export function useConversation() {
  return useQuery({
    queryKey: ['conversation'],
    queryFn: () => chatApi.getConversation(),
    staleTime: Infinity,
  });
}

export function useChatMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: ['chatMessages', conversationId],
    queryFn: () => (conversationId ? chatRepository.list(conversationId) : []),
    enabled: !!conversationId,
    refetchInterval: false,
  });
}

export function useSendMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const timezone = useAuthStore((s) => s.timezone);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['chatMessages', conversationId] });
    queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
  }, [queryClient, conversationId]);

  return useMutation({
    mutationFn: async (input: string | { text: string; quotedMessageId?: string; quotedContent?: string }) => {
      if (!conversationId) throw new Error('No active conversation');
      const text = typeof input === 'string' ? input : input.text;
      const quotedMessageId = typeof input === 'string' ? undefined : input.quotedMessageId;
      const quotedContent = typeof input === 'string' ? undefined : input.quotedContent;

      const clientMessageId = crypto.randomUUID();
      const now = new Date().toISOString();

      const userMessage: ChatMessageDto = {
        id: clientMessageId,
        conversationId,
        userId: '',
        role: 'USER',
        type: 'TEXT',
        content: text,
        metadata: null,
        clientMessageId,
        replyToMessageId: null,
        quotedMessageId: quotedMessageId ?? null,
        quotedContent: quotedContent ?? null,
        isEdited: false,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      };
      await chatRepository.upsert(userMessage, true);
      invalidate();

      const net = await NetInfo.fetch();
      if (!net.isConnected) {
        return handleOffline(text, conversationId, clientMessageId, timezone);
      }

      try {
        const payload: ChatRequest = {
          message: text,
          clientMessageId,
          timezone,
          localIsoDateTime: now,
          conversationId,
          quotedMessageId,
        };
        const { userMessage: serverUser, assistantMessages } = await chatApi.sendMessage(payload);
        await chatRepository.upsert(serverUser);
        for (const msg of assistantMessages) {
          await chatRepository.upsert(msg);
          const taskId = (msg.metadata as { taskId?: string } | null)?.taskId;
          if (taskId) await refreshTaskFromServer(taskId);
        }
      } catch {
        return handleOffline(text, conversationId, clientMessageId, timezone);
      } finally {
        invalidate();
      }
    },
  });

  async function handleOffline(text: string, convId: string, clientMessageId: string, tz: string) {
    const draft = tryLocalExtract(text);
    const now = new Date().toISOString();

    if (draft) {
      const taskId = crypto.randomUUID();
      await taskRepository.upsert({
        id: taskId,
        userId: '',
        title: draft.title,
        description: null,
        categoryId: null,
        category: { id: '', name: draft.category, color: null },
        priority: draft.priority,
        status: 'PENDING',
        startAt: null,
        dueAt: draft.dueAt?.toISOString() ?? null,
        timezone: tz,
        completedAt: null,
        estimatedDuration: null,
        sourceMessageId: null,
        recurrenceRuleId: null,
        isPinned: false,
        isOverdue: false,
        reminders: [],
        subtasks: [],
        createdAt: now,
        updatedAt: now,
      });

      await syncQueueRepository.enqueue({
        idempotencyKey: taskId,
        entityType: 'TASK',
        operationType: 'CREATE',
        entityId: taskId,
        payload: {
          id: taskId,
          title: draft.title,
          categoryName: draft.category,
          priority: draft.priority,
          dueAt: draft.dueAt?.toISOString() ?? null,
          timezone: tz,
          reminderMinutesBefore: [30, 10, 0],
          idempotencyKey: taskId,
        },
        clientTimestamp: now,
      });

      await chatRepository.upsert(
        {
          id: crypto.randomUUID(),
          conversationId: convId,
          userId: '',
          role: 'ASSISTANT',
          type: 'TASK_CARD',
          content: "You're offline, but I saved this task on your device — it'll sync once you're back online.",
          metadata: { taskId },
          clientMessageId: null,
          replyToMessageId: clientMessageId,
          quotedMessageId: null,
          quotedContent: null,
          isEdited: false,
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
        },
        true,
      );
    } else {
      await syncQueueRepository.enqueue({
        idempotencyKey: clientMessageId,
        entityType: 'CHAT_MESSAGE',
        operationType: 'CREATE',
        entityId: clientMessageId,
        payload: { message: text, clientMessageId, timezone: tz, localIsoDateTime: now, conversationId: convId },
        clientTimestamp: now,
      });

      await chatRepository.upsert(
        {
          // Deterministic (not random) so syncManager can find and remove this
          // placeholder once the real reply arrives, instead of leaving it
          // sitting next to the real reply as a duplicate once reconnected.
          id: offlineStubId(clientMessageId),
          conversationId: convId,
          userId: '',
          role: 'ASSISTANT',
          type: 'TEXT',
          content: "I'm offline right now, so I can't fully understand that yet — I'll process it as soon as you're back online.",
          metadata: null,
          clientMessageId: null,
          replyToMessageId: clientMessageId,
          quotedMessageId: null,
          quotedContent: null,
          isEdited: false,
          isDeleted: false,
          createdAt: now,
          updatedAt: now,
        },
        true,
      );
    }
  }
}
