import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileLogin } from '../../src/components/mobile-login';
import { ideaDisplayTitle, listIdeas, type MobileIdeaRow } from '../../src/db/ideas';
import { useSession } from '../../src/hooks/use-session';
import { getSupabaseClient } from '../../src/lib/supabase';

const messages = getMessages('tr');

export default function IdeasScreen() {
  const { session, loading } = useSession();
  const router = useRouter();
  const [ideas, setIdeas] = useState<MobileIdeaRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      return;
    }

    let cancelled = false;
    setBusy(true);
    setError(null);

    listIdeas(getSupabaseClient(), session.user.id)
      .then((rows) => {
        if (!cancelled) {
          setIdeas(rows);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(messages.mobileIdeasLoadFailed);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBusy(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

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
        <View style={styles.topbarLinks}>
          <Pressable onPress={() => router.push('/')}>
            <Text style={styles.link}>{messages.mobileCaptureLink}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/vault')}>
            <Text style={styles.link}>{messages.mobileVaultTitle}</Text>
          </Pressable>
        </View>
        <Text style={styles.muted}>{session.user.email}</Text>
      </View>

      <Text style={styles.title}>{messages.mobileIdeasTitle}</Text>

      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!busy && !error && ideas.length === 0 ? (
        <Text style={styles.muted}>{messages.mobileIdeasEmpty}</Text>
      ) : null}

      {ideas.map((idea) => (
        <Pressable
          key={idea.id}
          style={styles.card}
          onPress={() => router.push(`/ideas/${idea.id}`)}
        >
          <Text style={styles.cardTitle}>{ideaDisplayTitle(idea, messages.untitledIdea)}</Text>
          <Text style={styles.muted}>
            {new Date(idea.updated_at).toLocaleString('tr-TR')}
          </Text>
        </Pressable>
      ))}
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
  topbarLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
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
