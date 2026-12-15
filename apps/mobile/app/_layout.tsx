import { lazy, Suspense } from 'react';
import { Stack } from 'expo-router';
import { ReminderNotificationsBridge } from '../src/notifications/reminder-notifications-bridge';
import { isExpoGoClient } from '../src/lib/runtime';

const ShareIntentBridge = lazy(() => import('../src/share-intent/share-intent-bridge'));
const CaptureWidgetBridge = lazy(() => import('../src/widgets/capture-widget-bridge'));

const isExpoGoStoreClient = isExpoGoClient();

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <ReminderNotificationsBridge />
      {isExpoGoStoreClient ? null : (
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
