import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import type { MobileAiLocale, SocraticSessionView } from '../../api/mobile-ai';
import {
  startMobileSocraticSession,
  submitMobileSocraticAnswer,
} from '../../api/mobile-ai';

const MAX_SOCRATIC_ANSWER_LENGTH = 5000;
const SOCRATIC_DIMENSION_KEYS = [
  'problem',
  'audience',
  'location',
  'solution',
  'team',
  'capital',
  'revenue',
  'timing',
] as const;

function errorForCode(code: string, messages: Messages): string {
  switch (code) {
    case 'UNAUTHENTICATED':
      return messages.mobileAuthRequired;
    case 'NOT_FOUND':
    case 'SESSION_NOT_FOUND':
      return messages.socraticSessionNotFound;
    case 'AI_BLOCKED':
      return messages.aiPrivacyBlocked;
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return messages.aiProviderMissing;
    case 'QUOTA_EXCEEDED':
      return messages.aiQuotaExceeded;
    case 'EMPTY_CONTENT':
      return messages.aiEmptyContent;
    case 'CONTENT_TOO_LONG':
      return messages.documentTooLong;
    case 'EMPTY_ANSWER':
      return messages.socraticEmptyAnswer;
    case 'ANSWER_TOO_LONG':
      return messages.socraticAnswerTooLong;
    case 'SESSION_COMPLETE':
      return messages.socraticSessionComplete;
    case 'WEB_URL_MISSING':
      return messages.mobileAiWebUrlMissing;
    case 'NETWORK_ERROR':
      return messages.mobileAiNetworkError;
    default:
      return messages.socraticFailed;
  }
}

export function SocraticCoachPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  messages,
  onChanged,
}: {
  ideaId: string;
  locale: MobileAiLocale;
  allowAiProcessing: boolean;
  isVault: boolean;
  messages: Messages;
  onChanged: () => void;
}) {
  const [session, setSession] = useState<SocraticSessionView | null>(null);
  const [busy, setBusy] = useState<'idle' | 'starting' | 'submitting'>('idle');
  const [answer, setAnswer] = useState('');
  const [applyToDocument, setApplyToDocument] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <View style={styles.panel}>
        <Text style={styles.title}>{messages.socraticCoachTitle}</Text>
        <Text style={styles.muted}>{messages.aiPrivacyBlocked}</Text>
      </View>
    );
  }

  async function startSession() {
    if (busy !== 'idle') {
      return;
    }
    setBusy('starting');
    setError(null);
    setNotice(null);
    try {
      const result = await startMobileSocraticSession(ideaId, locale);
      if (result.status === 'error') {
        setError(errorForCode(result.code, messages));
        return;
      }
      setSession(result.session);
      setAnswer('');
      if (!result.persisted) {
        setNotice(messages.socraticPersistenceMissing);
      }
    } catch {
      setError(messages.socraticFailed);
    } finally {
      setBusy('idle');
    }
  }

  async function submitAnswer(answerOverride?: string) {
    if (!session || busy !== 'idle') {
      return;
    }
    const text = (answerOverride ?? answer).trim();
    if (!text) {
      setError(messages.socraticEmptyAnswer);
      return;
    }
    setBusy('submitting');
    setError(null);
    setNotice(null);
    try {
      const result = await submitMobileSocraticAnswer({
        ideaId,
        sessionId: session.id,
        answer: text,
        applyToDocument,
        locale,
      });
      if (result.status === 'error') {
        setError(errorForCode(result.code, messages));
        return;
      }
      setSession(result.session);
      setAnswer('');
      if (!result.persisted) {
        setNotice(messages.socraticPersistenceMissing);
      } else if (applyToDocument && !result.documentUpdated) {
        setNotice(messages.socraticAnswerSavedNoDocument);
      } else {
        setNotice(messages.socraticAnswerSaved);
      }
      onChanged();
    } catch {
      setError(messages.socraticFailed);
    } finally {
      setBusy('idle');
    }
  }

  const pending = session?.pending ?? null;

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{messages.socraticCoachTitle}</Text>

      {!session ? (
        <>
          <Text style={styles.muted}>{messages.mobileSocraticIntro}</Text>
          <Pressable
            style={[styles.primaryButton, busy !== 'idle' && styles.disabled]}
            onPress={() => void startSession()}
            disabled={busy !== 'idle'}
          >
            {busy === 'starting' ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : null}
            <Text style={styles.primaryButtonText}>
              {busy === 'starting' ? messages.socraticStarting : messages.socraticStart}
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {messages.socraticProgressLabel}: {session.completenessScore}%
            </Text>
            <Pressable
              onPress={() => {
                setSession(null);
                setAnswer('');
                setError(null);
                setNotice(null);
              }}
              disabled={busy !== 'idle'}
            >
              <Text style={styles.link}>{messages.socraticNewSession}</Text>
            </Pressable>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, session.completenessScore))}%` }]}
            />
          </View>

          <View style={styles.dimensionWrap}>
            {SOCRATIC_DIMENSION_KEYS.map((dimension) => {
              const missing = session.missingDimensions.includes(dimension);
              return (
                <View
                  key={dimension}
                  style={[styles.dimensionChip, missing ? styles.dimensionMissing : styles.dimensionCovered]}
                >
                  <Text style={styles.dimensionText}>{dimension}</Text>
                </View>
              );
            })}
          </View>

          {pending ? (
            <View style={styles.questionCard}>
              <Text style={styles.fieldLabel}>{messages.socraticQuestionLabel}</Text>
              <Text style={styles.questionText}>{pending.question}</Text>
              {pending.suggestions.length > 0 ? (
                <View style={styles.suggestionWrap}>
                  {pending.suggestions.map((suggestion) => (
                    <Pressable
                      key={suggestion}
                      style={styles.suggestionButton}
                      onPress={() => setAnswer(suggestion)}
                      disabled={busy !== 'idle'}
                    >
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <Text style={styles.fieldLabel}>{messages.socraticAnswerLabel}</Text>
              <TextInput
                style={styles.input}
                value={answer}
                onChangeText={setAnswer}
                placeholder={messages.socraticAnswerPlaceholder}
                placeholderTextColor={colors.mutedText}
                multiline
                maxLength={MAX_SOCRATIC_ANSWER_LENGTH}
                editable={busy === 'idle'}
              />
              <Pressable
                style={styles.checkboxRow}
                onPress={() => setApplyToDocument((value) => !value)}
                disabled={busy !== 'idle'}
              >
                <View style={[styles.checkbox, applyToDocument && styles.checkboxChecked]}>
                  {applyToDocument ? <Text style={styles.checkboxMark}>✓</Text> : null}
                </View>
                <Text style={styles.checkboxLabel}>{messages.socraticApplyToDocument}</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryButton, busy !== 'idle' && styles.disabled]}
                onPress={() => void submitAnswer()}
                disabled={busy !== 'idle'}
              >
                {busy === 'submitting' ? (
                  <ActivityIndicator color={colors.primaryText} />
                ) : null}
                <Text style={styles.primaryButtonText}>
                  {busy === 'submitting'
                    ? messages.socraticAnswerSubmitting
                    : messages.socraticAnswerSubmit}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.success}>{messages.socraticComplete}</Text>
          )}
        </>
      )}

      {notice ? <Text style={styles.success}>{notice}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  muted: {
    fontSize: 14,
    color: colors.mutedText,
    lineHeight: 20,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedText,
    textTransform: 'uppercase',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryButtonText: {
    color: colors.primaryText,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: colors.primary,
  },
  dimensionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  dimensionChip: {
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
  },
  dimensionCovered: {
    backgroundColor: colors.background,
    borderColor: colors.success,
    opacity: 0.85,
  },
  dimensionMissing: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  dimensionText: {
    fontSize: 11,
    color: colors.text,
  },
  questionCard: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 24,
  },
  suggestionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  suggestionButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    backgroundColor: colors.background,
  },
  suggestionText: {
    fontSize: 13,
    color: colors.text,
  },
  input: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
    textAlignVertical: 'top',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxMark: {
    color: colors.primaryText,
    fontSize: 14,
    fontWeight: '700',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  success: {
    fontSize: 14,
    color: colors.success,
    lineHeight: 20,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
  },
});
