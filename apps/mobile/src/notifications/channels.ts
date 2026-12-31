import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const REMINDER_CHANNEL_ID = 'task-reminders';
export const DEADLINE_CHANNEL_ID = 'task-deadlines';
export const TASK_REMINDER_CATEGORY = 'task-reminder';

export async function setupNotificationChannelsAndCategories() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Task reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#128C7E',
      sound: 'default',
    });
    await Notifications.setNotificationChannelAsync(DEADLINE_CHANNEL_ID, {
      name: 'Task deadlines',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#EF4444',
      sound: 'default',
    });
  }

  await Notifications.setNotificationCategoryAsync(TASK_REMINDER_CATEGORY, [
    { identifier: 'MARK_COMPLETED', buttonTitle: 'Complete', options: { opensAppToForeground: false } },
    { identifier: 'SNOOZE_10', buttonTitle: 'Snooze 10m', options: { opensAppToForeground: false } },
    { identifier: 'SNOOZE_30', buttonTitle: 'Snooze 30m', options: { opensAppToForeground: false } },
    { identifier: 'OPEN', buttonTitle: 'Open', options: { opensAppToForeground: true } },
  ]);

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}
