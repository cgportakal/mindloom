import { lazy, Suspense, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getLocales } from 'expo-localization';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { BridgeErrorBoundary } from '../src/components/bridge-error-boundary';
import { LocaleProvider } from '../src/i18n/locale-context';
import { ReminderNotificationsBridge } from '../src/notifications/reminder-notifications-bridge';
import { resolveMobileLocale } from '../src/lib/locale';
import { isExpoGoClient } from '../src/lib/runtime';

const ShareIntentBridge = lazy(() => import('../src/share-intent/share-intent-bridge'));
const CaptureWidgetBridge = lazy(() => import('../src/widgets/capture-widget-bridge'));

const isExpoGoStoreClient = isExpoGoClient();

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const deviceLanguage = getLocales()[0]?.languageCode ?? null;
  const messages = getMessages(resolveMobileLocale(null, deviceLanguage));
  const [retrying, setRetrying] = useState(false);

  async function handleRetry() {
    if (retrying) {
      return;
    }
    setRetrying(true);
    try {
      await retry();
    } catch {
      // Stay on the error screen so the user can retry again.
    } finally {
      setRetrying(false);
    }
  }

  return (
    <View style={styles.errorShell} accessibilityLiveRegion="polite">
      <Text style={styles.errorTitle} accessibilityRole="header">
        {messages.errorTitle}
      </Text>
      <Text style={styles.errorBody}>{messages.errorBody}</Text>
      <Pressable
        accessibilityRole="button"
        disabled={retrying}
        onPress={() => void handleRetry()}
        style={[styles.retryButton, retrying ? styles.retryButtonDisabled : null]}
      >
        <Text style={styles.retryLabel}>
          {retrying ? messages.loadingLabel : messages.errorRetry}
        </Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <LocaleProvider>
      <Stack screenOptions={{ headerShown: false }} />
      <ReminderNotificationsBridge />
      {isExpoGoStoreClient ? null : (
        <BridgeErrorBoundary>
          <Suspense fallback={null}>
            <ShareIntentBridge />
          </Suspense>
        </BridgeErrorBoundary>
      )}
      {isExpoGoStoreClient ? null : (
        <BridgeErrorBoundary>
          <Suspense fallback={null}>
            <CaptureWidgetBridge />
          </Suspense>
        </BridgeErrorBoundary>
      )}
    </LocaleProvider>
  );
}

const styles = StyleSheet.create({
  errorShell: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  errorBody: {
    color: colors.mutedText,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  retryButtonDisabled: {
    opacity: 0.6,
  },
  retryLabel: {
    color: colors.primaryText,
    fontSize: 16,
    fontWeight: '700',
  },
});
