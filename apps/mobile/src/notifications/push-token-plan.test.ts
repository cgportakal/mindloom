import { describe, expect, it } from 'vitest';
import {
  buildPushTokenRow,
  getEasProjectIdFromConfig,
  isExpoPushToken,
} from './push-token-plan';

describe('getEasProjectIdFromConfig', () => {
  it('reads the EAS project id', () => {
    expect(
      getEasProjectIdFromConfig({ extra: { eas: { projectId: 'a60ab3a3-8af2-4d17-a674-26289ac1755b' } } }),
    ).toBe('a60ab3a3-8af2-4d17-a674-26289ac1755b');
  });

  it('returns null for missing or malformed config', () => {
    expect(getEasProjectIdFromConfig(null)).toBeNull();
    expect(getEasProjectIdFromConfig({})).toBeNull();
    expect(getEasProjectIdFromConfig({ extra: { eas: { projectId: '   ' } } })).toBeNull();
  });
});

describe('isExpoPushToken', () => {
  it('accepts Expo push tokens and rejects others', () => {
    expect(isExpoPushToken('ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]')).toBe(true);
    expect(isExpoPushToken('ExponentPushToken[]')).toBe(false);
    expect(isExpoPushToken('fcm-token')).toBe(false);
    expect(isExpoPushToken(null)).toBe(false);
  });
});

describe('buildPushTokenRow', () => {
  it('normalises the device name and timestamp', () => {
    expect(
      buildPushTokenRow(
        'user-1',
        'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]',
        'android',
        '  SM-A276B  ',
        new Date('2026-12-13T10:00:00.000Z'),
      ),
    ).toEqual({
      user_id: 'user-1',
      expo_push_token: 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]',
      platform: 'android',
      device_name: 'SM-A276B',
      last_seen_at: '2026-12-13T10:00:00.000Z',
    });
  });
});
