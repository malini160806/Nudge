import * as Notifications from 'expo-notifications';
import type { TaskDto, ReminderDto } from '@nudge/shared';
import { REMINDER_CHANNEL_ID, DEADLINE_CHANNEL_ID, TASK_REMINDER_CATEGORY } from './channels';
import { getExactAlarmStatus } from './permissions';
import { taskRepository } from '../db/taskRepository';

function reminderBody(task: TaskDto, minutesBeforeDue: number | null) {
  if (minutesBeforeDue === 0 || minutesBeforeDue === null) return `Your task "${task.title}" is due now.`;
  if (minutesBeforeDue < 60) return `${minutesBeforeDue} minutes remaining to complete "${task.title}".`;
  const hours = Math.round(minutesBeforeDue / 60);
  return `${hours} hour${hours === 1 ? '' : 's'} remaining to complete "${task.title}".`;
}

async function deliveryMode(): Promise<'alarmClock' | 'bestEffort'> {
  const exact = await getExactAlarmStatus();
  return exact ? 'alarmClock' : 'bestEffort';
}

export async function scheduleReminder(task: TaskDto, reminder: ReminderDto): Promise<string | null> {
  const remindAt = new Date(reminder.remindAt);
  if (remindAt.getTime() <= Date.now()) return null;

  const isDeadline = reminder.minutesBeforeDue === 0 || reminder.minutesBeforeDue === null;
  const delivery = await deliveryMode();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: isDeadline ? `${task.title} is due now` : task.title,
      body: reminderBody(task, reminder.minutesBeforeDue),
      categoryIdentifier: TASK_REMINDER_CATEGORY,
      data: { taskId: task.id, reminderId: reminder.id },
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: remindAt,
      channelId: isDeadline ? DEADLINE_CHANNEL_ID : REMINDER_CHANNEL_ID,
      delivery,
    } as Notifications.DateTriggerInput,
  });
}

export async function cancelNotification(notificationId: string | null | undefined) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Already fired or cancelled — nothing to do.
  }
}

/** Cancels any existing local notifications for this task, then schedules fresh ones from its current reminders. */
export async function syncTaskNotifications(task: TaskDto) {
  for (const reminder of task.reminders) {
    await cancelNotification((reminder as ReminderDto & { notificationId?: string }).notificationId);
  }

  const updatedReminders: ReminderDto[] = [];
  for (const reminder of task.reminders) {
    const notificationId = await scheduleReminder(task, reminder);
    updatedReminders.push({ ...reminder, notificationId });
  }

  await taskRepository.upsert({ ...task, reminders: updatedReminders });
}

export async function cancelAllTaskNotifications(task: TaskDto) {
  for (const reminder of task.reminders) {
    await cancelNotification((reminder as ReminderDto & { notificationId?: string }).notificationId);
  }
}

export async function snoozeNotification(task: TaskDto, reminderId: string, minutes: number) {
  const reminder = task.reminders.find((r) => r.id === reminderId);
  if (!reminder) return;
  await cancelNotification(reminder.notificationId);

  const newRemindAt = new Date(Date.now() + minutes * 60_000).toISOString();
  const notificationId = await scheduleReminder(task, { ...reminder, remindAt: newRemindAt });

  const updatedReminders = task.reminders.map((r) => (r.id === reminderId ? { ...r, remindAt: newRemindAt, notificationId, status: 'SNOOZED' as const } : r));
  await taskRepository.upsert({ ...task, reminders: updatedReminders });
}
