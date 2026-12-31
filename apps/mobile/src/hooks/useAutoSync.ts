import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useQueryClient } from '@tanstack/react-query';
import { runSync } from '../offline/syncManager';

const STEADY_STATE_INTERVAL_MS = 5 * 60 * 1000;
const MIN_BACKOFF_MS = 10 * 1000;
const MAX_BACKOFF_MS = STEADY_STATE_INTERVAL_MS;

/** Flushes the offline queue and pulls fresh data (tasks + chat) on launch, reconnect, and app foreground.
 * A failed pass retries with exponential backoff (10s, 20s, 40s... capped at 5min) instead of
 * silently waiting out the full 5-minute cadence; a successful pass resets back to that cadence. */
export function useAutoSync() {
  const queryClient = useQueryClient();
  const backoffRef = useRef(MIN_BACKOFF_MS);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleNext = useRef((delayMs: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => syncAndInvalidate.current(), delayMs);
  });

  const syncAndInvalidate = useRef(async () => {
    try {
      await runSync();
      backoffRef.current = MIN_BACKOFF_MS;
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      // Partial match: invalidates every ['chatMessages', conversationId] entry,
      // so messages merged in the background (other devices, edits, deletions,
      // history backfill) actually show up without a manual refresh.
      queryClient.invalidateQueries({ queryKey: ['chatMessages'] });
      scheduleNext.current(STEADY_STATE_INTERVAL_MS);
    } catch {
      scheduleNext.current(backoffRef.current);
      backoffRef.current = Math.min(backoffRef.current * 2, MAX_BACKOFF_MS);
    }
  });

  useEffect(() => {
    syncAndInvalidate.current();

    const unsubscribeNet = NetInfo.addEventListener((state) => {
      if (state.isConnected) syncAndInvalidate.current();
    });

    const appStateSub = AppState.addEventListener('change', (status) => {
      if (status === 'active') syncAndInvalidate.current();
    });

    return () => {
      unsubscribeNet();
      appStateSub.remove();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [queryClient]);
}
