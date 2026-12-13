export interface PushTokenRow {
  user_id: string;
  expo_push_token: string;
  platform: 'android' | 'ios';
  device_name: string | null;
  last_seen_at: string;
}

const EXPO_TOKEN_PATTERN = /^ExponentPushToken\[[A-Za-z0-9_-]{10,}\]$/;

export function getEasProjectIdFromConfig(config: unknown): string | null {
  if (!config || typeof config !== 'object') {
    return null;
  }

  const extra = (config as { extra?: unknown }).extra;
  if (!extra || typeof extra !== 'object') {
    return null;
  }

  const eas = (extra as { eas?: unknown }).eas;
  if (!eas || typeof eas !== 'object') {
    return null;
  }

  const projectId = (eas as { projectId?: unknown }).projectId;
  return typeof projectId === 'string' && projectId.trim() ? projectId.trim() : null;
}

export function isExpoPushToken(value: unknown): value is string {
  return typeof value === 'string' && EXPO_TOKEN_PATTERN.test(value);
}

export function buildPushTokenRow(
  userId: string,
  token: string,
  platform: 'android' | 'ios',
  deviceName: string | null,
  now: Date,
): PushTokenRow {
  return {
    user_id: userId,
    expo_push_token: token,
    platform,
    device_name: deviceName?.trim() || null,
    last_seen_at: now.toISOString(),
  };
}
