import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  theme: 'system' | 'light' | 'dark';
  exactAlarmsGranted: boolean;
  notificationsGranted: boolean;
  deviceId: string | null;
  setTheme: (theme: SettingsState['theme']) => void;
  setPermissions: (exactAlarms: boolean, notifications: boolean) => void;
  setDeviceId: (id: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      exactAlarmsGranted: false,
      notificationsGranted: false,
      deviceId: null,
      setTheme: (theme) => set({ theme }),
      setPermissions: (exactAlarms, notifications) => set({ exactAlarmsGranted: exactAlarms, notificationsGranted: notifications }),
      setDeviceId: (id) => set({ deviceId: id }),
    }),
    { name: 'nudge.settings', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
