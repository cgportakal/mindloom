import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as Crypto from 'expo-crypto';
import { colors, spacing } from '@mindloom/ui-tokens';
import { enqueueCapture } from '../db/capture-queue';
import { notifyCaptureQueued } from '../db/capture-events';
import { useLocale, useMessages } from '../i18n/locale-context';
import { getSupabaseClient } from '../lib/supabase';
import { persistMediaFile, removePersistedMediaFile } from '../media/media-files';
import { saveSharedCaptureFlow, type ShareFlowError } from './share-intent-flow';
import { planShareCaptures } from './share-plan';

function ShareIntentHandler() {
  const messages = useMessages();
  const locale = useLocale();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const [error, setError] = useState<ShareFlowError | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const stableIdsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!hasShareIntent) {
      return;
    }

    let cancelled = false;

    async function handleShare() {
      try {
        let userId: string | null = null;
        try {
          const {
            data: { session },
          } = await getSupabaseClient().auth.getSession();
          userId = session?.user.id ?? null;
        } catch {
          userId = null;
        }

        if (cancelled) {
          return;
        }

        const plan = planShareCaptures(shareIntent);
        let nextIdCursor = 0;

        const result = await saveSharedCaptureFlow({
          userId,
          plan,
          locale,
          enqueueCapture,
          persistMediaFile,
          removeMediaFile: removePersistedMediaFile,
          nextId: () => {
            const index = nextIdCursor;
            nextIdCursor += 1;
            if (!stableIdsRef.current[index]) {
              stableIdsRef.current[index] = Crypto.randomUUID();
            }
            return stableIdsRef.current[index];
          },
        });

        if (cancelled) {
          return;
        }

        if (result.ok) {
          stableIdsRef.current = [];
          setError(null);
          notifyCaptureQueued();
          resetShareIntent();
          return;
        }

        setError(result.code);
      } catch {
        if (!cancelled) {
          setError('SHARE_CAPTURE_FAILED');
        }
      }
    }

    void handleShare();

    return () => {
      cancelled = true;
    };
  }, [hasShareIntent, locale, resetShareIntent, retryTick, shareIntent]);

  if (!error) {
    return null;
  }

  const isAuthRequired = error === 'AUTH_REQUIRED';

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={styles.message}>
          {isAuthRequired ? messages.mobileAuthRequired : messages.mobileShareIntentFailed}
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileShareIntentDiscard}
            hitSlop={8}
            onPress={() => {
              setError(null);
              stableIdsRef.current = [];
              resetShareIntent();
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>{messages.mobileShareIntentDiscard}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileRetry}
            hitSlop={8}
            onPress={() => {
              setError(null);
              setRetryTick((value) => value + 1);
            }}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{messages.mobileRetry}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function ShareIntentBridge() {
  return (
    <ShareIntentProvider>
      <ShareIntentHandler />
    </ShareIntentProvider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl,
    zIndex: 20,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
