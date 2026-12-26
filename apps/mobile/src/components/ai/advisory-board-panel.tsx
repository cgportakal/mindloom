import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import {
  createMobileAdvisoryPivotBranch,
  runMobileAdvisoryBoard,
  type AdvisoryBoardReport,
  type AdvisoryBoardView,
  type AdvisoryPersona,
  type MobileAiLocale,
} from '../../api/mobile-ai';

function personaLabel(persona: AdvisoryPersona, messages: Messages): string {
  switch (persona) {
    case 'finance':
      return messages.advisoryPersonaFinance;
    case 'marketing':
      return messages.advisoryPersonaMarketing;
    case 'devil_advocate':
      return messages.advisoryPersonaDevil;
    case 'customer':
      return messages.advisoryPersonaCustomer;
  }
}

const LEAN_CANVAS_KEYS: Array<{
  key: keyof AdvisoryBoardReport['leanCanvas'];
  label: keyof Messages;
}> = [
  { key: 'problem', label: 'advisoryLeanProblem' },
  { key: 'customerSegments', label: 'advisoryLeanCustomerSegments' },
  { key: 'uniqueValueProposition', label: 'advisoryLeanUniqueValueProposition' },
  { key: 'solution', label: 'advisoryLeanSolution' },
  { key: 'channels', label: 'advisoryLeanChannels' },
  { key: 'revenueStreams', label: 'advisoryLeanRevenueStreams' },
  { key: 'costStructure', label: 'advisoryLeanCostStructure' },
  { key: 'keyMetrics', label: 'advisoryLeanKeyMetrics' },
  { key: 'unfairAdvantage', label: 'advisoryLeanUnfairAdvantage' },
];

function errorForCode(code: string, messages: Messages): string {
  switch (code) {
    case 'UNAUTHENTICATED':
      return messages.mobileAuthRequired;
    case 'AI_BLOCKED':
      return messages.aiPrivacyBlocked;
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return messages.aiProviderMissing;
    case 'QUOTA_EXCEEDED':
      return messages.aiQuotaExceeded;
    case 'CONTENT_TOO_LONG':
      return messages.documentTooLong;
    case 'EMPTY_CONTENT':
      return messages.aiEmptyContent;
    case 'PIVOT_INVALID':
    case 'CREATE_FAILED':
      return messages.advisoryPivotBranchFailed;
    case 'WEB_URL_MISSING':
      return messages.mobileAiWebUrlMissing;
    case 'NETWORK_ERROR':
      return messages.mobileAiNetworkError;
    default:
      return messages.advisoryFailed;
  }
}

export function AdvisoryBoardPanel({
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
  onChanged?: () => void;
}) {
  const [report, setReport] = useState<AdvisoryBoardView | null>(null);
  const [busy, setBusy] = useState(false);
  const [pivotBusy, setPivotBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <View style={styles.panel}>
        <Text style={styles.title}>{messages.advisoryPanelTitle}</Text>
        <Text style={styles.muted}>{messages.aiPrivacyBlocked}</Text>
      </View>
    );
  }

  async function runBoard() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await runMobileAdvisoryBoard(ideaId, locale);
      if (result.status === 'error') {
        setError(errorForCode(result.code, messages));
        return;
      }
      setReport(result.report);
    } catch {
      setError(messages.advisoryFailed);
    } finally {
      setBusy(false);
    }
  }

  async function createPivotBranch(index: number) {
    if (pivotBusy !== null) {
      return;
    }
    setPivotBusy(index);
    setError(null);
    setNotice(null);
    try {
      const result = await createMobileAdvisoryPivotBranch({
        ideaId,
        pivotIndex: index,
      });
      if (result.status === 'error') {
        setError(messages.advisoryPivotBranchFailed);
        return;
      }
      setNotice(messages.advisoryPivotBranchCreated);
      onChanged?.();
    } catch {
      setError(messages.advisoryPivotBranchFailed);
    } finally {
      setPivotBusy(null);
    }
  }

  const swot = report
    ? [
        { label: messages.advisorySwotStrengths, items: report.report.swot.strengths },
        { label: messages.advisorySwotWeaknesses, items: report.report.swot.weaknesses },
        { label: messages.advisorySwotOpportunities, items: report.report.swot.opportunities },
        { label: messages.advisorySwotThreats, items: report.report.swot.threats },
      ]
    : [];

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{messages.advisoryPanelTitle}</Text>
      <Text style={styles.muted}>{messages.advisoryPanelDescription}</Text>

      <Pressable
        style={[styles.primaryButton, busy && styles.disabled]}
        onPress={() => void runBoard()}
        disabled={busy}
      >
        {busy ? <ActivityIndicator color={colors.primaryText} /> : null}
        <Text style={styles.primaryButtonText}>
          {busy ? messages.advisoryStarting : messages.advisoryStart}
        </Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.success}>{notice}</Text> : null}

      {report ? (
        <View style={styles.reportCard}>
          <View style={styles.reportHeader}>
            <Text style={styles.reportTitle}>{messages.advisoryReportTitle}</Text>
            <Text style={styles.meta}>
              {new Date(report.createdAt).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-US',
              )}
            </Text>
          </View>
          <Text style={styles.meta}>
            {messages.aiProviderLabel}: {report.providerModel}
            {report.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${report.estimatedCostUsd.toFixed(6)}`}
            {report.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </Text>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.advisorySummaryLabel}</Text>
            <Text style={styles.summary}>{report.report.executiveSummary}</Text>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.advisoryPersonasTitle}</Text>
            {report.report.personaReviews.map((review) => (
              <View key={review.persona} style={styles.personaCard}>
                <Text style={styles.personaLabel}>{personaLabel(review.persona, messages)}</Text>
                <Text style={styles.itemTitle}>{review.headline}</Text>
                <Text style={styles.itemBody}>{review.assessment}</Text>
                <Text style={styles.subLabel}>{messages.advisoryQuestionsLabel}</Text>
                {review.keyQuestions.map((question, index) => (
                  <Text key={index} style={styles.listText}>
                    • {question}
                  </Text>
                ))}
                <Text style={styles.subLabel}>{messages.advisoryRecommendationsLabel}</Text>
                {review.recommendations.map((recommendation, index) => (
                  <Text key={index} style={styles.listText}>
                    • {recommendation}
                  </Text>
                ))}
              </View>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.advisorySwotTitle}</Text>
            {swot.map((quadrant) => (
              <View key={quadrant.label} style={styles.swotCard}>
                <Text style={styles.itemTitle}>{quadrant.label}</Text>
                {quadrant.items.map((item, index) => (
                  <Text key={index} style={styles.listText}>
                    • {item}
                  </Text>
                ))}
              </View>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.advisoryLeanCanvasTitle}</Text>
            {LEAN_CANVAS_KEYS.map((box) => (
              <View key={box.key} style={styles.canvasBox}>
                <Text style={styles.itemTitle}>{messages[box.label]}</Text>
                <Text style={styles.itemBody}>{report.report.leanCanvas[box.key]}</Text>
              </View>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.advisoryRiskPivotsTitle}</Text>
            {report.report.riskPivots.map((item, index) => (
              <View key={index} style={styles.pivotCard}>
                <Text style={styles.subLabel}>{messages.advisoryRiskLabel}</Text>
                <Text style={styles.itemBody}>{item.risk}</Text>
                <Text style={styles.subLabel}>{messages.advisoryMitigationLabel}</Text>
                <Text style={styles.itemBody}>{item.mitigation}</Text>
                <Text style={styles.subLabel}>{messages.advisoryPivotLabel}</Text>
                <Text style={styles.itemBody}>{item.pivot}</Text>
                <Pressable
                  style={[styles.secondaryButton, pivotBusy !== null && styles.disabled]}
                  onPress={() => void createPivotBranch(index)}
                  disabled={pivotBusy !== null}
                >
                  {pivotBusy === index ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : null}
                  <Text style={styles.secondaryButtonText}>
                    {pivotBusy === index
                      ? messages.advisoryPivotBranchCreating
                      : messages.advisoryCreatePivotBranch}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ) : null}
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
  subLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.mutedText,
    textTransform: 'uppercase',
    marginTop: spacing.xs,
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
  secondaryButton: {
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
    lineHeight: 20,
  },
  success: {
    fontSize: 14,
    color: colors.success,
    lineHeight: 20,
  },
  reportCard: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  meta: {
    fontSize: 12,
    color: colors.mutedText,
    lineHeight: 18,
  },
  sectionBlock: {
    gap: spacing.xs,
  },
  summary: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  personaCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
    backgroundColor: colors.background,
  },
  personaLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  itemBody: {
    fontSize: 13,
    color: colors.mutedText,
    lineHeight: 19,
  },
  listText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 21,
  },
  swotCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
  },
  canvasBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
    backgroundColor: colors.background,
  },
  pivotCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
  },
});
