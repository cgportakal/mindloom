import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}));

import { authStorage } from './secure-storage';

describe('mobile authStorage web policy', () => {
  it('does not read or persist tokens on web', async () => {
    await expect(authStorage.getItem('session')).resolves.toBeNull();
    await expect(authStorage.setItem('session', 'token')).rejects.toThrow(
      'AUTH_STORAGE_UNSUPPORTED_ON_WEB',
    );
  });
});
