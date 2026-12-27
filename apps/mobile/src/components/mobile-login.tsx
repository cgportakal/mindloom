import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { authErrorMessage, type Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { isExpoGoClient } from '../lib/runtime';
import { getSupabaseClient } from '../lib/supabase';

function getAuthRedirectUrl(): string {
  // Expo Go can only open exp:// links; dev/standalone builds use the app scheme.
  const expoGoHost = isExpoGoClient() ? Constants.expoGoConfig?.debuggerHost : undefined;

  if (expoGoHost) {
    return `exp://${expoGoHost}/--/auth/callback`;
  }

  return Linking.createURL('auth/callback');
}

export function MobileLogin({ messages }: { messages: Messages }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const devEmail = process.env.EXPO_PUBLIC_DEV_AUTH_EMAIL?.trim() ?? '';
  const devPassword = process.env.EXPO_PUBLIC_DEV_AUTH_PASSWORD ?? '';
  const autoLoginEnabled = __DEV__ && devEmail.length > 0 && devPassword.length > 0;
  const [autoPending, setAutoPending] = useState(autoLoginEnabled);

  useEffect(() => {
    if (!autoLoginEnabled) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { error: authError } = await getSupabaseClient().auth.signInWithPassword({
          email: devEmail,
          password: devPassword,
        });
        if (!cancelled) {
          if (authError) {
            setError(authErrorMessage(authError, messages, messages.mobileAutoLoginFailed));
          }
          setAutoPending(false);
        }
      } catch (autoLoginError) {
        if (!cancelled) {
          setError(authErrorMessage(autoLoginError, messages, messages.mobileAutoLoginFailed));
          setAutoPending(false);
        }
      }
    })().catch(() => {
      if (!cancelled) {
        setError(messages.mobileAutoLoginFailed);
        setAutoPending(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [autoLoginEnabled, devEmail, devPassword, messages]);

  async function submit() {
    if (!email.trim() || pending) {
      return;
    }

    setPending(true);
    setError(null);
    setStatus(null);

    try {
      const supabase = getSupabaseClient();
      const redirectTo = getAuthRedirectUrl();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });

      if (authError) {
        setError(authErrorMessage(authError, messages));
      } else {
        setStatus(messages.mobileCheckEmail);
      }
    } catch (submitError) {
      setError(authErrorMessage(submitError, messages));
    } finally {
      setPending(false);
    }
  }

  if (autoPending) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.autoLoginText}>{messages.mobileAutoLogin}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{messages.mobileLoginTitle}</Text>
      <Text style={styles.subtitle}>{messages.tagline}</Text>

      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder={messages.mobileEmailPlaceholder}
        placeholderTextColor={colors.mutedText}
        accessibilityLabel={messages.emailLabel}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={pending ? messages.saving : messages.mobileSendLink}
        accessibilityState={{ disabled: pending, busy: pending }}
        style={styles.button}
        onPress={() => {
          void submit().catch(() => {
            setError(messages.authErrorGeneric);
            setPending(false);
          });
        }}
        disabled={pending}
      >
        {pending ? (
          <ActivityIndicator color={colors.primaryText} />
        ) : (
          <Text style={styles.buttonText}>{messages.mobileSendLink}</Text>
        )}
      </Pressable>

      {status ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">
          {status}
        </Text>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.mutedText,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  autoLoginText: {
    color: colors.mutedText,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    backgroundColor: colors.surface,
  },
  button: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.primaryText,
    fontWeight: '700',
  },
  success: {
    color: colors.success,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
