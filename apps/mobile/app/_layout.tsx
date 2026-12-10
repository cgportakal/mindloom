import { lazy, Suspense } from 'react';
import { Stack } from 'expo-router';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const ShareIntentBridge = lazy(() => import('../src/share-intent/share-intent-bridge'));

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      {isExpoGo ? null : (
        <Suspense fallback={null}>
          <ShareIntentBridge />
        </Suspense>
      )}
    </>
  );
}
