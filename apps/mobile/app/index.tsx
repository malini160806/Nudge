import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';

export default function Index() {
  const { user, hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!hasHydrated) return;
    router.replace(user ? '/(tabs)/dashboard' : '/auth/login');
  }, [hasHydrated, user]);

  return (
    <View className="flex-1 items-center justify-center bg-background dark:bg-dark-background">
      <ActivityIndicator color="#128C7E" />
    </View>
  );
}
