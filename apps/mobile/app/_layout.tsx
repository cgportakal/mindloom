import { lazy, Suspense } from 'react';
import { Stack } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ReminderNotificationsBridge } from '../src/notifications/reminder-notifications-bridge';

const ShareIntentBridge = lazy(() => import('../src/share-intent/share-intent-bridge'));

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <ReminderNotificationsBridge />
      {isExpoGo ? null : (
        <Suspense fallback={null}>
          <ShareIntentBridge />
        </Suspense>
      )}
    </>
  );
}
