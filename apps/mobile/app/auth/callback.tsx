import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, spacing } from '@mindloom/ui-tokens';
import { getSupabaseClient } from '../../src/lib/supabase';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) {
      return;
    }
    handled.current = true;

    async function finishSignIn() {
      let code = Array.isArray(params.code) ? params.code[0] : params.code;

      if (!code) {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          const parsed = Linking.parse(initialUrl);
          const rawCode = parsed.queryParams?.code;
          code = Array.isArray(rawCode) ? rawCode[0] : rawCode;
        }
      }

      if (!code) {
        setError('MISSING_AUTH_CODE');
        return;
      }

      const supabase = getSupabaseClient();
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        setError(exchangeError.message);
        return;
      }

      router.replace('/');
    }

    void finishSignIn();
  }, [params.code, router]);

  return (
    <View style={styles.container}>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.text}>Oturum tamamlanıyor...</Text>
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
});
