import { useEffect, useState, type ReactNode } from 'react';
import { View, Text, ScrollView, Switch, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { AlarmClock, Bell, LogOut, Moon, User } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { authApi } from '../../src/api/auth';
import { resetLocalDataForLogout } from '../../src/offline/syncManager';
import { getExactAlarmStatus, requestExactAlarmPermission, ensureNotificationPermission } from '../../src/notifications/permissions';
import { Button } from '../../src/components/ui/Button';

function Row({ icon: Icon, label, right }: { icon: typeof Bell; label: string; right: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between bg-surface dark:bg-dark-surface px-4 py-3.5 border-b border-border dark:border-dark-border last:border-b-0">
      <View className="flex-row items-center gap-3">
        <Icon size={18} color="#74847E" />
        <Text className="text-ink dark:text-dark-ink text-[14px]">{label}</Text>
      </View>
      {right}
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const { theme, setTheme, exactAlarmsGranted, notificationsGranted, setPermissions } = useSettingsStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const exact = await getExactAlarmStatus();
      setPermissions(exact, notificationsGranted);
    })();
  }, []);

  async function handleLogout() {
    setLoading(true);
    try {
      await authApi.logout();
      // Order matters: wipe the local SQLite cache and sync bookkeeping, then
      // drop every cached/in-flight query, THEN flip the signed-in user —
      // otherwise a screen still mounted on the old `user` could refetch and
      // repopulate a query cache entry a beat before it's cleared. Without
      // this, the next signed-in account on this device could briefly see
      // (or, for queued-but-unsent chat messages, actually send as itself)
      // the previous account's data.
      await resetLocalDataForLogout();
      queryClient.clear();
      setUser(null);
      router.replace('/auth/login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-background dark:bg-dark-background" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}>
      <View className="items-center mb-6 px-4">
        <View className="w-20 h-20 rounded-full bg-primary items-center justify-center mb-3">
          <User size={34} color="#fff" />
        </View>
        <Text className="font-heading text-lg text-ink dark:text-dark-ink">{user?.name ?? 'Nudge user'}</Text>
        <Text className="text-muted dark:text-dark-muted text-sm">{user?.email}</Text>
      </View>

      <Text className="px-4 text-xs font-sans-semibold text-muted dark:text-dark-muted mb-2 uppercase">Notifications</Text>
      <View className="mx-4 rounded-card overflow-hidden border border-border dark:border-dark-border">
        <Row
          icon={Bell}
          label="Notifications enabled"
          right={
            <Switch
              value={notificationsGranted}
              onValueChange={async () => setPermissions(exactAlarmsGranted, await ensureNotificationPermission())}
              trackColor={{ false: '#D1D5DB', true: '#128C7E' }}
              thumbColor="#ffffff"
            />
          }
        />
        <Row
          icon={AlarmClock}
          label="Exact alarm permission"
          right={
            <Pressable
              onPress={async () => {
                const granted = await requestExactAlarmPermission();
                setPermissions(granted, notificationsGranted);
                if (!granted) Alert.alert('Exact alarms', 'Reminders will still fire, just without guaranteed precise timing until this is enabled in system settings.');
              }}
            >
              <Text className="text-xs font-sans-semibold text-primary">{exactAlarmsGranted ? 'Granted' : 'Enable'}</Text>
            </Pressable>
          }
        />
      </View>

      <Text className="px-4 text-xs font-sans-semibold text-muted dark:text-dark-muted mb-2 mt-6 uppercase">Appearance</Text>
      <View className="mx-4 rounded-card overflow-hidden border border-border dark:border-dark-border">
        <Row
          icon={Moon}
          label="Theme"
          right={
            <View className="flex-row gap-2">
              {(['system', 'light', 'dark'] as const).map((t) => (
                <Pressable key={t} onPress={() => setTheme(t)} className={`px-2.5 py-1 rounded-full ${theme === t ? 'bg-primary' : 'bg-background dark:bg-dark-background'}`}>
                  <Text className={`text-xs ${theme === t ? 'text-white' : 'text-muted dark:text-dark-muted'}`}>{t}</Text>
                </Pressable>
              ))}
            </View>
          }
        />
      </View>

      <View className="mx-4 mt-8">
        <Button label="Log out" variant="danger" loading={loading} onPress={handleLogout} />
      </View>
    </ScrollView>
  );
}
