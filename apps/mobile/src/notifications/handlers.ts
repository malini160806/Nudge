import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { taskRepository } from '../db/taskRepository';
import { tasksApi } from '../api/tasks';
import { snoozeNotification, cancelAllTaskNotifications } from './scheduler';

export function registerNotificationResponseHandler() {
  return Notifications.addNotificationResponseReceivedListener(async (response) => {
    const data = response.notification.request.content.data as { taskId?: string; reminderId?: string };
    const { actionIdentifier } = response;
    if (!data?.taskId) return;

    const task = await taskRepository.get(data.taskId);
    if (!task) return;

    switch (actionIdentifier) {
      case 'MARK_COMPLETED': {
        await cancelAllTaskNotifications(task);
        await taskRepository.upsert({ ...task, status: 'COMPLETED', completedAt: new Date().toISOString() });
        try {
          await tasksApi.complete(task.id);
        } catch {
          // Will reconcile on next sync.
        }
        break;
      }
      case 'SNOOZE_5':
      case 'SNOOZE_10':
      case 'SNOOZE_30': {
        const minutes = actionIdentifier === 'SNOOZE_5' ? 5 : actionIdentifier === 'SNOOZE_10' ? 10 : 30;
        if (data.reminderId) await snoozeNotification(task, data.reminderId, minutes);
        break;
      }
      case Notifications.DEFAULT_ACTION_IDENTIFIER:
      case 'OPEN':
      default:
        router.push(`/task/${task.id}`);
        break;
    }
  });
}
