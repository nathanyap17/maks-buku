import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { getKitchen } from './api';
import type { Kitchen } from './types';

const CACHE_KEY = 'last_kitchen';
let memory: Kitchen | null = null;

/** This phone's kitchen. While loading or offline, the last known one. */
export function useKitchen(onError?: (e: unknown) => void) {
  const [kitchen, setShown] = useState<Kitchen | null>(memory);

  const setKitchen = useCallback((next: Kitchen) => {
    memory = next;
    setShown(next);
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  useEffect(() => {
    getKitchen()
      .then(setKitchen)
      .catch(async (e) => {
        onError?.(e);
        const cached = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
        if (cached) setShown((now) => now ?? (JSON.parse(cached) as Kitchen));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per screen
  }, []);

  return { kitchen, setKitchen };
}
