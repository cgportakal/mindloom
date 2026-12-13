import { isRunningInExpoGo } from 'expo';

/**
 * Returns true only in the Expo Go app.
 *
 * `Constants.executionEnvironment` cannot be used for this: it reports
 * `storeClient` for development builds (`expo-dev-client`) as well, and
 * `Constants.expoGoConfig.debuggerHost` is populated by the Metro dev server in
 * development builds too. The Expo Go native module is the only reliable
 * signal; standalone and development builds do not ship it.
 */
export function isExpoGoClient(): boolean {
  return isRunningInExpoGo();
}
