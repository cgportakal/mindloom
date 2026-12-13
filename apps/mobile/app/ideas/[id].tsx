import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileLogin } from '../../src/components/mobile-login';
import {
  getHeadVersionId,
  getIdea,
  ideaDisplayTitle,
  listVersions,
  rollbackVersion,
  type MobileIdeaDetail,
  type MobileVersionRow,
} from '../../src/db/ideas';
import { useSession } from '../../src/hooks/use-session';
import { getSupabaseClient } from '../../src/lib/supabase';
import { authorKindLabel, versionLabel } from '../../src/versioning/labels';

const messages = getMessages('tr');

export default function IdeaVersionsScreen() {
  const { session, loading } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const ideaId = typeof params.id === 'string' ? params.id : null;

  const [idea, setIdea] = useState<MobileIdeaDetail | null>(null);
  const [versions, setVersions] = useState<MobileVersionRow[]>([]);
  const [headVersionId, setHeadVersionId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session || !ideaId) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();
      const nextIdea = await getIdea(supabase, ideaId);

      if (!nextIdea) {
        setIdea(null);
        setVersions([]);
        setError(messages.mobileIdeasLoadFailed);
        return;
      }

      const [nextVersions, nextHead] = await Promise.all([
        listVersions(supabase, nextIdea.id),
        getHeadVersionId(supabase, nextIdea.active_branch_id),
      ]);

      setIdea(nextIdea);
      setVersions(nextVersions);
      setHeadVersionId(nextHead);
    } catch {
      setError(messages.mobileIdeasLoadFailed);
    } finally {
      setBusy(false);
    }
  }, [ideaId, session]);

  useEffect(() => {
    void load();
  }, [load]);

  async function restore(versionId: string) {
    if (restoringId) {
      return;
    }

    setRestoringId(versionId);
    setFeedback(null);
    setError(null);

    try {
      await rollbackVersion(getSupabaseClient(), versionId);
      setFeedback(messages.mobileVersionRestored);
      await load();
    } catch {
      setError(messages.mobileVersionRestoreFailed);
    } finally {
      setRestoringId(null);
    }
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

      <Text style={styles.title}>
        {idea ? ideaDisplayTitle(idea, messages.untitledIdea) : messages.mobileVersionsTitle}
      </Text>

      {busy ? <ActivityIndicator color={colors.primary} /> : null}
      {feedback ? <Text style={styles.success}>{feedback}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!busy && versions.length === 0 && !error ? (
        <Text style={styles.muted}>{messages.mobileNoVersions}</Text>
      ) : null}

      {versions.map((version) => {
        const isHead = version.id === headVersionId;
        const restoring = restoringId === version.id;

        return (
          <View style={styles.card} key={version.id}>
            <View style={styles.versionMeta}>
              <Text style={styles.versionLabel}>{versionLabel(version.version_number)}</Text>
              <Text style={styles.muted}>{authorKindLabel(version.author_kind, messages)}</Text>
              {isHead ? (
                <Text style={styles.currentBadge}>{messages.mobileVersionCurrent}</Text>
              ) : null}
            </View>

            <Text style={styles.versionSummary}>
              {version.change_summary?.trim() || messages.versionSummaryFallback}
            </Text>
            <Text style={styles.muted}>
              {new Date(version.created_at).toLocaleString('tr-TR')}
            </Text>

            {isHead ? null : (
              <Pressable
                style={[styles.restoreButton, restoring && styles.buttonDisabled]}
                onPress={() => void restore(version.id)}
                disabled={restoringId !== null}
              >
                <Text style={styles.restoreText}>
                  {restoring ? messages.versionRestoring : messages.mobileVersionRestore}
                </Text>
              </Pressable>
            )}
          </View>
        );
      })}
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
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  success: {
    color: colors.success,
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: 6,
  },
  versionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  versionLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  currentBadge: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  versionSummary: {
    color: colors.text,
    fontSize: 13,
  },
  restoreButton: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  restoreText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
