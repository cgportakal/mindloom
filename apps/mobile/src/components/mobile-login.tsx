import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { getSupabaseClient } from '../lib/supabase';

function getAuthRedirectUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

  // Expo Go cannot open the custom app scheme; use its exp:// dev URL instead.
  if (isExpoGo && hostUri) {
    return `exp://${hostUri}/--/auth/callback`;
  }

  return Linking.createURL('auth/callback');
}

export function MobileLogin({ messages }: { messages: Messages }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        setError(authError.message);
      } else {
        setStatus(messages.mobileCheckEmail);
      }
    } finally {
      setPending(false);
    }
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
      />

      <Pressable style={styles.button} onPress={() => void submit()} disabled={pending}>
        {pending ? (
          <ActivityIndicator color={colors.primaryText} />
        ) : (
          <Text style={styles.buttonText}>{messages.mobileSendLink}</Text>
        )}
      </Pressable>

      {status ? <Text style={styles.success}>{status}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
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
