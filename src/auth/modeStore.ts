/**
 * Remembers the last app mode (customer or companion) in secure storage, like the session tokens.
 * Web (dev only) falls back to localStorage. Failures are ignored: the app then starts in
 * customer mode, which is always safe.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type AppMode = 'customer' | 'companion';

const KEY = 'companion.mode.v1';

export async function loadMode(): Promise<AppMode> {
  try {
    const raw =
      Platform.OS === 'web'
        ? (globalThis.localStorage?.getItem(KEY) ?? null)
        : await SecureStore.getItemAsync(KEY);
    return raw === 'companion' ? 'companion' : 'customer';
  } catch {
    return 'customer';
  }
}

export async function saveMode(mode: AppMode): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, mode);
    else await SecureStore.setItemAsync(KEY, mode);
  } catch {
    /* not critical: next launch starts in customer mode */
  }
}
