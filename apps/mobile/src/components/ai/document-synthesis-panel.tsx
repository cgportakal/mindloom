import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import {
  applyMobileSynthesis,
  previewMobileSynthesis,
  type MobileAiLocale,
  type SynthesisPreviewSuccess,
} from '../../api/mobile-ai';

function errorForCode(code: string, messages: Messages): string {
  switch (code) {
    case 'UNAUTHENTICATED':
      return messages.mobileAuthRequired;
    case 'NOT_FOUND':
      return messages.socraticSessionNotFound;
    case 'AI_BLOCKED':
      return messages.aiPrivacyBlocked;
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return messages.aiProviderMissing;
    case 'QUOTA_EXCEEDED':
      return messages.aiQuotaExceeded;
    case 'NO_NEW_ENTRIES':
      return messages.synthesisNoNewEntries;
    case 'EMPTY_CONTENT':
      return messages.aiEmptyContent;
    case 'CONTENT_TOO_LONG':
      return messages.documentTooLong;
    case 'NO_CHANGES':
      return messages.synthesisNoChanges;
    case 'LEDGER_FAILED':
      return messages.synthesisPersistenceFailed;
    case 'VERSION_CONFLICT':
      return messages.synthesisVersionConflict;
    case 'WEB_URL_MISSING':
      return messages.mobileAiWebUrlMissing;
    case 'NETWORK_ERROR':
      return messages.mobileAiNetworkError;
    default:
      return messages.synthesisFailed;
  }
}

export function DocumentSynthesisPanel({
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
  const [result, setResult] = useState<SynthesisPreviewSuccess | null>(null);
  const [busy, setBusy] = useState<'idle' | 'previewing' | 'applying'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <View style={styles.panel}>
        <Text style={styles.title}>{messages.synthesisPanelTitle}</Text>
        <Text style={styles.muted}>{messages.aiPrivacyBlocked}</Text>
      </View>
    );
  }

  async function preview() {
    if (busy !== 'idle') {
      return;
    }
    setBusy('previewing');
    setError(null);
    setNotice(null);
    try {
      const previewResult = await previewMobileSynthesis(ideaId, locale);
      if (previewResult.status === 'error') {
        setError(errorForCode(previewResult.code, messages));
        return;
      }
      setResult(previewResult);
    } catch {
      setError(messages.synthesisFailed);
    } finally {
      setBusy('idle');
    }
  }

  async function apply() {
    if (!result || busy !== 'idle') {
      return;
    }
    setBusy('applying');
    setError(null);
    setNotice(null);
    try {
      const applyResult = await applyMobileSynthesis({
        ideaId,
        analysisId: result.preview.analysisId,
      });
      if (applyResult.status === 'error') {
        setError(errorForCode(applyResult.code, messages));
        return;
      }
      setResult(null);
      setNotice(messages.synthesisApplied);
      onChanged();
    } catch {
      setError(messages.synthesisFailed);
    } finally {
      setBusy('idle');
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{messages.synthesisPanelTitle}</Text>

      {!result ? (
        <Pressable
          style={[styles.primaryButton, busy !== 'idle' && styles.disabled]}
          onPress={() => void preview()}
          disabled={busy !== 'idle'}
        >
          {busy === 'previewing' ? <ActivityIndicator color={colors.primaryText} /> : null}
          <Text style={styles.primaryButtonText}>
            {busy === 'previewing' ? messages.synthesisStarting : messages.synthesisStart}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>{messages.synthesisPreviewTitle}</Text>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>
                v{result.preview.currentVersionNumber} → v{result.preview.currentVersionNumber + 1}
              </Text>
            </View>
          </View>

          <Text style={styles.meta}>
            {result.provider} · {result.model}
            {result.estimatedCostUsd === null
              ? ''
              : ` · $${result.estimatedCostUsd.toFixed(6)}`}
          </Text>
          <Text style={styles.meta}>
            {messages.synthesisSourceCount}: {result.preview.sourceEntryCount}
          </Text>

          <Text style={styles.fieldLabel}>{messages.synthesisSummaryLabel}</Text>
          <Text style={styles.summary}>{result.preview.changeSummary}</Text>

          <Text style={styles.fieldLabel}>{messages.synthesisDiffLabel}</Text>
          <Text style={styles.previewContent}>{result.preview.synthesizedContent}</Text>

          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                setResult(null);
                setError(null);
              }}
              disabled={busy !== 'idle'}
            >
              <Text style={styles.link}>{messages.mobileCancel}</Text>
            </Pressable>
            <Pressable
              style={[styles.primaryButton, styles.applyButton, busy !== 'idle' && styles.disabled]}
              onPress={() => void apply()}
              disabled={busy !== 'idle'}
            >
              {busy === 'applying' ? <ActivityIndicator color={colors.primaryText} /> : null}
              <Text style={styles.primaryButtonText}>
                {busy === 'applying' ? messages.synthesisApplying : messages.synthesisApply}
              </Text>
            </Pressable>
          </View>
        </View>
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
  previewCard: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  versionBadge: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  versionBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  meta: {
    fontSize: 12,
    color: colors.mutedText,
  },
  summary: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  previewContent: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  applyButton: {
    flex: 1,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    paddingVertical: spacing.sm,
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
