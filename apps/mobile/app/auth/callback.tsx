import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { authErrorMessage } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { useMessages } from '../../src/i18n/locale-context';
import { getSupabaseClient } from '../../src/lib/supabase';

export default function AuthCallbackScreen() {
  const messages = useMessages();
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(true);
  const handled = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runCallback = useCallback(async () => {
    if (mountedRef.current) {
      setPending(true);
      setError(null);
    }

    try {
      let code = Array.isArray(params.code) ? params.code[0] : params.code;

      if (!code) {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          const parsed = Linking.parse(initialUrl);
          const rawCode = parsed.queryParams?.code;
          code = Array.isArray(rawCode) ? rawCode[0] : rawCode;
        }
      }

      if (!mountedRef.current) {
        return;
      }

      if (!code) {
        setError(messages.authErrorMissingCode);
        return;
      }

      const supabase = getSupabaseClient();
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (!mountedRef.current) {
        return;
      }

      if (exchangeError) {
        setError(authErrorMessage(exchangeError, messages));
        return;
      }

      router.replace('/');
    } catch (callbackError) {
      if (mountedRef.current) {
        setError(authErrorMessage(callbackError, messages));
      }
    } finally {
      if (mountedRef.current) {
        setPending(false);
      }
    }
  }, [messages, params.code, router]);

  useEffect(() => {
    if (handled.current) {
      return;
    }
    handled.current = true;
    void runCallback().catch(() => {
      if (mountedRef.current) {
        setError(messages.authErrorGeneric);
        setPending(false);
      }
    });
  }, [messages, runCallback]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.mobileRetry}
            style={styles.retryButton}
            onPress={() => {
              void runCallback().catch(() => {
                if (mountedRef.current) {
                  setError(messages.authErrorGeneric);
                  setPending(false);
                }
              });
            }}
            disabled={pending}
          >
            <Text style={styles.retryText}>{messages.mobileRetry}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.text} accessibilityLiveRegion="polite">
            {messages.authCallbackPending}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  text: {
    color: colors.mutedText,
    marginTop: spacing.md,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    color: colors.text,
    fontWeight: '600',
  },
});
