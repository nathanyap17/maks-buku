import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { listRecipes } from './api';
import type { Recipe } from './types';

const CACHE_KEY = 'last_recipes';
let memory: Recipe[] | null = null;

/** The recipes this phone can see, newest first. Offline, the last saved list. */
export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(memory);
  const [offline, setOffline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      memory = await listRecipes();
      setRecipes(memory);
      setOffline(false);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(memory)).catch(() => {});
    } catch {
      setOffline(true);
      const cached = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
      setRecipes((now) => now ?? (cached ? (JSON.parse(cached) as Recipe[]) : []));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { recipes, offline, refresh };
}
