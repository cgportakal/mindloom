import { lazy, Suspense } from 'react';
import { Stack } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ReminderNotificationsBridge } from '../src/notifications/reminder-notifications-bridge';
import { isExpoGoClient } from '../src/lib/runtime';

const ShareIntentBridge = lazy(() => import('../src/share-intent/share-intent-bridge'));
const CaptureWidgetBridge = lazy(() => import('../src/widgets/capture-widget-bridge'));

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const isExpoGoStoreClient = isExpoGoClient();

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
      {isExpoGoStoreClient ? null : (
        <Suspense fallback={null}>
          <CaptureWidgetBridge />
        </Suspense>
      )}
    </>
  );
}
