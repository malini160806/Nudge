import '../global.css';
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import * as SplashScreen from 'expo-splash-screen';
import { initDatabase } from '../src/db/client';
import { setupNotificationChannelsAndCategories } from '../src/notifications/channels';
import { ensureNotificationPermission } from '../src/notifications/permissions';
import { registerNotificationResponseHandler } from '../src/notifications/handlers';
import { useSettingsStore } from '../src/store/settingsStore';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const setPermissions = useSettingsStore((s) => s.setPermissions);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
      } catch (error) {
        console.warn('DB init skipped (unsupported on this platform):', error);
      }
      try {
        await setupNotificationChannelsAndCategories();
        const notifGranted = await ensureNotificationPermission();
        setPermissions(false, notifGranted);
      } catch (error) {
        console.warn('Notification setup skipped (unsupported on this platform):', error);
      }
      setReady(true);
    })();

    let sub: { remove: () => void } | undefined;
    try {
      sub = registerNotificationResponseHandler();
    } catch (error) {
      console.warn('Notification response handler unavailable:', error);
    }
    return () => sub?.remove();
  }, [setPermissions]);

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready, fontsLoaded]);

  if (!ready || !fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="task/[id]" options={{ presentation: 'modal' }} />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
