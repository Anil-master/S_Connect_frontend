/**
 * Where the session lives. Native: expo-secure-store (Keychain / Keystore).
 * Web (dev only, `npx expo start --web`): SecureStore has no web support, so we fall back to
 * localStorage, which is NOT secure storage; acceptable for local development only.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type StoredSession = {
  accessToken: string;
  refreshToken: string;
  userId: string;
  phone: string;
};

export interface TokenStore {
  load(): Promise<StoredSession | null>;
  save(session: StoredSession): Promise<void>;
  clear(): Promise<void>;
}

const KEY = 'companion.session.v1';

const backend = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        return globalThis.localStorage?.getItem(KEY) ?? null;
      } catch {
        return null;
      }
    }
    return SecureStore.getItemAsync(KEY);
  },
  async set(value: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.setItem(KEY, value);
      } catch {
        /* private mode etc.: session lasts for this tab only */
      }
      return;
    }
    await SecureStore.setItemAsync(KEY, value);
  },
  async remove(): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.removeItem(KEY);
      } catch {
        /* ignore */
      }
      return;
    }
    await SecureStore.deleteItemAsync(KEY);
  },
};

/** Persistent store with an in-memory cache so every request does not hit the Keychain. */
export function createTokenStore(): TokenStore {
  let cache: StoredSession | null | undefined;
  return {
    async load() {
      if (cache !== undefined) return cache;
      const raw = await backend.get();
      try {
        cache = raw ? (JSON.parse(raw) as StoredSession) : null;
      } catch {
        cache = null;
      }
      return cache;
    },
    async save(session) {
      cache = session;
      await backend.set(JSON.stringify(session));
    },
    async clear() {
      cache = null;
      await backend.remove();
    },
  };
}

export const tokenStore = createTokenStore();
