import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileLogin } from '../src/components/mobile-login';
import { MobileVaultUnlock } from '../src/components/mobile-vault-unlock';
import { ideaDisplayTitle, listVaultIdeas, type MobileIdeaRow } from '../src/db/ideas';
import { useSession } from '../src/hooks/use-session';
import { getSupabaseClient } from '../src/lib/supabase';
import {
  isVaultUnlocked,
  lockVault,
} from '../src/vault/vault-access';
import { hasVaultPin } from '../src/vault/vault-api';

const messages = getMessages('tr');

export default function VaultScreen() {
  const { session, loading } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [ideas, setIdeas] = useState<MobileIdeaRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const pinConfigured = await hasVaultPin(supabase);
      setHasPin(pinConfigured);
      const unlockedNow = isVaultUnlocked(session.user.id);
      setUnlocked(unlockedNow);
      if (unlockedNow) {
        setIdeas(await listVaultIdeas(supabase, session.user.id));
      } else {
        setIdeas([]);
      }
    } catch {
      setError(messages.mobileVaultFailed);
    } finally {
      setBusy(false);
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        lockVault();
        setUnlocked(false);
        setIdeas([]);
      }
    });
    return () => subscription.remove();
  }, []);

  function lock() {
    lockVault();
    setUnlocked(false);
    setIdeas([]);
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <MobileLogin messages={messages} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.push('/ideas')}>
          <Text style={styles.link}>{messages.mobileBack}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/')}>
          <Text style={styles.link}>{messages.mobileCaptureLink}</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{messages.mobileVaultTitle}</Text>
      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!unlocked ? (
        <MobileVaultUnlock
          supabase={getSupabaseClient()}
          userId={session.user.id}
          hasPin={hasPin}
          messages={messages}
          onUnlocked={() => void load()}
        />
      ) : (
        <View style={styles.content}>
          <View style={styles.toolbar}>
            <Text style={styles.muted}>{messages.vaultUnlockedNote}</Text>
            <Pressable onPress={lock}>
              <Text style={styles.link}>{messages.mobileVaultLockButton}</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>{messages.vaultListTitle}</Text>
          {ideas.length === 0 ? (
            <Text style={styles.muted}>{messages.mobileVaultEmpty}</Text>
          ) : (
            ideas.map((idea) => (
              <Pressable
                key={idea.id}
                style={styles.card}
                onPress={() => router.push(`/ideas/${idea.id}`)}
              >
                <Text style={styles.cardTitle}>
                  {ideaDisplayTitle(idea, messages.untitledIdea)}
                </Text>
                <Text style={styles.muted}>
                  {new Date(idea.updated_at).toLocaleString('tr-TR')}
                </Text>
              </Pressable>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: 64,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    gap: spacing.md,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
    flexShrink: 1,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: 4,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
