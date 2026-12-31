import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Android 12+ requires a separate exact-alarm permission for AlarmManager-precise
 * delivery. If denied, we fall back to 'bestEffort' delivery (see scheduler.ts) —
 * reminders still fire, just without the hard-real-time guarantee.
 */
export async function getExactAlarmStatus(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const { status } = await Notifications.getExactAlarmPermissionsAsync();
  return status === 'granted';
}

export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  await Notifications.requestExactAlarmPermissionsAsync();
  return getExactAlarmStatus();
}
