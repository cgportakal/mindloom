import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Crypto from 'expo-crypto';
import { getMessages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import { MobileLogin } from '../src/components/mobile-login';
import { enqueueCapture } from '../src/db/capture-queue';
import { useCaptureQueue } from '../src/hooks/use-capture-queue';
import { useSession } from '../src/hooks/use-session';
import { getSupabaseClient } from '../src/lib/supabase';

const messages = getMessages('tr');

export default function CaptureScreen() {
  const { session, loading } = useSession();
  const { summary, recent, syncing, isOnline, syncNow, refresh, retry, remove, clearSynced } =
    useCaptureQueue(session?.user.id);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

  async function saveCapture() {
    const cleanText = text.trim();
    if (!cleanText || saving) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      await enqueueCapture({
        clientMutationId: Crypto.randomUUID(),
        text: cleanText,
        locale: 'tr',
        captureSource: 'mobile_quick',
        capturedAt: new Date().toISOString(),
      });

      setText('');
      setFeedback(messages.mobileSavedLocal);
      await refresh();
      const result = await syncNow();

      if (result.authRequired) {
        setFeedback(messages.mobileAuthRequired);
      } else if (result.failed > 0) {
        setFeedback(messages.mobileSyncError);
      } else if (result.synced > 0) {
        setFeedback(messages.mobileSynced);
      }
    } catch {
      setFeedback(messages.mobileSyncError);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await getSupabaseClient().auth.signOut();
  }

  const pendingCount = summary.pending + summary.retryWait + summary.syncing;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topbar}>
          <View>
            <Text style={styles.brand}>{messages.appName}</Text>
            <Text style={styles.muted}>{session.user.email}</Text>
          </View>
          <Pressable onPress={() => void signOut()}>
            <Text style={styles.link}>{messages.mobileSignOut}</Text>
          </Pressable>
        </View>

        <Text style={styles.title}>{messages.mobileCaptureTitle}</Text>

        <TextInput
          style={styles.textarea}
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          placeholder={messages.mobileCapturePlaceholder}
          placeholderTextColor={colors.mutedText}
        />

        <Pressable
          style={[styles.button, (!text.trim() || saving) && styles.buttonDisabled]}
          onPress={() => void saveCapture()}
          disabled={!text.trim() || saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <Text style={styles.buttonText}>{messages.mobileSave}</Text>
          )}
        </Pressable>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

        <View style={styles.queueCard}>
          <View style={styles.topbar}>
            <Text style={styles.sectionTitle}>{messages.mobileQueue}</Text>
            <Text style={styles.muted}>
              {isOnline ? 'online' : 'offline'} · {pendingCount} {messages.mobilePending}
            </Text>
          </View>

          <Pressable
            style={[styles.secondaryButton, (!isOnline || syncing) && styles.buttonDisabled]}
            onPress={() => void syncNow()}
            disabled={!isOnline || syncing}
          >
            <Text style={styles.secondaryButtonText}>
              {syncing ? '...' : messages.mobileSyncNow}
            </Text>
          </Pressable>

          {summary.synced > 0 ? (
            <Pressable style={styles.clearButton} onPress={() => void clearSynced()}>
              <Text style={styles.action}>{messages.mobileClearSynced}</Text>
            </Pressable>
          ) : null}

          {recent.length === 0 ? (
            <Text style={styles.muted}>{messages.mobileNoQueue}</Text>
          ) : (
            recent.map((capture) => (
              <View key={capture.clientMutationId} style={styles.queueItem}>
                <Text style={styles.queueText}>{capture.text}</Text>
                <View style={styles.queueFooter}>
                  <Text style={styles.muted}>
                    {capture.status === 'synced'
                      ? messages.mobileSynced
                      : capture.status === 'failed'
                        ? `${messages.mobileSyncError}${
                            capture.lastErrorCode ? ` · ${capture.lastErrorCode}` : ''
                          }`
                        : messages.mobileSavedLocal}
                  </Text>
                  {capture.status === 'failed' ? (
                    <Pressable
                      onPress={() => void retry(capture.clientMutationId)}
                      disabled={!isOnline || syncing}
                    >
                      <Text
                        style={[styles.action, (!isOnline || syncing) && styles.buttonDisabled]}
                      >
                        {messages.mobileRetry}
                      </Text>
                    </Pressable>
                  ) : null}
                  {capture.status === 'synced' ? (
                    <Pressable onPress={() => void remove(capture.clientMutationId)}>
                      <Text style={styles.action}>{messages.mobileRemove}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: spacing.lg,
    paddingTop: 64,
    gap: spacing.md,
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brand: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginTop: spacing.md,
  },
  muted: {
    color: colors.mutedText,
    fontSize: 12,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
  textarea: {
    minHeight: 130,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.primaryText,
    fontWeight: '700',
  },
  feedback: {
    color: colors.success,
    fontSize: 13,
  },
  queueCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.md,
    backgroundColor: colors.surface,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  queueItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  queueText: {
    color: colors.text,
    marginBottom: 4,
  },
  queueFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  action: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  clearButton: {
    alignSelf: 'flex-end',
    marginBottom: spacing.xs,
  },
});
