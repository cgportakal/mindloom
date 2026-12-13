import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { getSupabaseClient } from '../lib/supabase';
import {
  buildPushTokenRow,
  getEasProjectIdFromConfig,
  isExpoPushToken,
} from './push-token-plan';

export type PushRegistrationStatus =
  | 'registered'
  | 'expo-go'
  | 'no-project'
  | 'denied'
  | 'unauthenticated'
  | 'failed';

function isExpoGoClient(): boolean {
  return (
    Boolean(Constants.expoGoConfig?.debuggerHost) ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  );
}

/**
 * Registers the device's Expo push token for server-side notifications.
 * Requires a development build with EAS project + FCM credentials; Expo Go
 * cannot obtain usable remote push tokens.
 */
export async function registerPushToken(): Promise<PushRegistrationStatus> {
  if (isExpoGoClient()) {
    return 'expo-go';
  }

  const projectId = getEasProjectIdFromConfig(Constants.expoConfig);
  if (!projectId) {
    return 'no-project';
  }

  const current = await Notifications.getPermissionsAsync();
  const status =
    current.status === 'granted'
      ? 'granted'
      : (await Notifications.requestPermissionsAsync()).status;

  if (status !== 'granted') {
    return 'denied';
  }

  const supabase = getSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    return 'unauthenticated';
  }

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
  if (!isExpoPushToken(tokenResult.data)) {
    return 'failed';
  }

  const row = buildPushTokenRow(
    user.id,
    tokenResult.data,
    Platform.OS === 'ios' ? 'ios' : 'android',
    Constants.deviceName ?? null,
    new Date(),
  );

  const { error } = await supabase
    .from('push_tokens')
    .upsert(row, { onConflict: 'user_id,expo_push_token' });

  return error ? 'failed' : 'registered';
}
