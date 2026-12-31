import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useQueryClient } from '@tanstack/react-query';
import { runSync } from '../offline/syncManager';

/** Flushes the offline queue and pulls fresh data on launch, reconnect, and app foreground. */
export function useAutoSync() {
  const queryClient = useQueryClient();
  const syncAndInvalidate = useRef(async () => {
    await runSync().catch(() => undefined);
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
  });

  useEffect(() => {
    syncAndInvalidate.current();

    const unsubscribeNet = NetInfo.addEventListener((state) => {
      if (state.isConnected) syncAndInvalidate.current();
    });

    const appStateSub = AppState.addEventListener('change', (status) => {
      if (status === 'active') syncAndInvalidate.current();
    });

    const interval = setInterval(() => syncAndInvalidate.current(), 5 * 60 * 1000);

    return () => {
      unsubscribeNet();
      appStateSub.remove();
      clearInterval(interval);
    };
  }, [queryClient]);
}
