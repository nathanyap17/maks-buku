import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export interface Settings {
  /** Language of the labels. `both` is English with Chinese. */
  lang: 'both' | 'en' | 'zh' | 'ms';
  sounds: boolean;
  volume: 'soft' | 'medium' | 'loud';
  vibrate: boolean;
  /** Read answers aloud as soon as they arrive. */
  speak: boolean;
  /** Keep the screen on while cooking. */
  awake: boolean;
}

const KEY = 'settings';
let current: Settings = { lang: 'both', sounds: true, volume: 'medium', vibrate: true, speak: true, awake: true };
const listeners = new Set<() => void>();

export const getSettings = () => current;

export function setSettings(change: Partial<Settings>) {
  current = { ...current, ...change };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}

export async function loadSettings() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) current = { ...current, ...JSON.parse(saved) };
  } catch {
    // keep the defaults
  }
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSettings,
    getSettings,
  );
}
