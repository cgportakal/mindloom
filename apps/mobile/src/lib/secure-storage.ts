import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createChunkedStorage, type ChunkedKeyValueStore } from './chunked-storage';

const KEY_PREFIX = 'mindloom.auth.';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const secureStore: ChunkedKeyValueStore = {
  getItem: (key) => SecureStore.getItemAsync(key, SECURE_OPTIONS),
  setItem: (key, value) => SecureStore.setItemAsync(key, value, SECURE_OPTIONS),
  removeItem: (key) => SecureStore.deleteItemAsync(key, SECURE_OPTIONS),
};

// expo-secure-store is unavailable on web. Never persist auth tokens in a
// plaintext SQLite/IndexedDB store there; fail closed and require an SSR
// httpOnly-cookie flow instead.
const webUnsupportedStore: ChunkedKeyValueStore = {
  getItem: async () => null,
  setItem: async () => {
    throw new Error('AUTH_STORAGE_UNSUPPORTED_ON_WEB');
  },
  removeItem: async () => undefined,
};

export const authStorage: ChunkedKeyValueStore = createChunkedStorage(
  Platform.OS === 'web' ? webUnsupportedStore : secureStore,
  { keyPrefix: KEY_PREFIX },
);
