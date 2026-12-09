import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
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

// expo-secure-store is not available on web; keep the SQLite key-value store
// fallback so the shared client still builds for every platform.
const sqliteStore: ChunkedKeyValueStore = {
  getItem: (key) => Storage.getItem(key),
  setItem: (key, value) => Storage.setItem(key, value),
  removeItem: (key) => Storage.removeItem(key),
};

export const authStorage: ChunkedKeyValueStore = createChunkedStorage(
  Platform.OS === 'web' ? sqliteStore : secureStore,
  { keyPrefix: KEY_PREFIX },
);
