import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import {
  importMobileActionPlan,
  runMobileActionPlan,
  type ActionPlanView,
  type MobileAiLocale,
} from '../../api/mobile-ai';

function formatMoney(amount: number, currency: string, locale: MobileAiLocale): string {
  try {
    return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
}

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
    case 'IMPORT_FAILED':
    case 'UPDATE_FAILED':
      return messages.actionPlanImportFailed;
    case 'WEB_URL_MISSING':
      return messages.mobileAiWebUrlMissing;
    case 'NETWORK_ERROR':
      return messages.mobileAiNetworkError;
    default:
      return messages.actionPlanFailed;
  }
}

export function ActionPlanPanel({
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
  const [plan, setPlan] = useState<ActionPlanView | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <View style={styles.panel}>
        <Text style={styles.title}>{messages.actionPlanPanelTitle}</Text>
        <Text style={styles.muted}>{messages.aiPrivacyBlocked}</Text>
      </View>
    );
  }

  async function runPlan() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await runMobileActionPlan(ideaId, locale);
      if (result.status === 'error') {
        setError(errorForCode(result.code, messages));
        return;
      }
      setPlan(result.plan);
      setImported(false);
    } catch {
      setError(messages.actionPlanFailed);
    } finally {
      setBusy(false);
    }
  }

  async function importPlan() {
    if (!plan || importing || imported) {
      return;
    }
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const result = await importMobileActionPlan({
        ideaId,
        analysisId: plan.id,
      });
      if (result.status === 'error') {
        setError(messages.actionPlanImportFailed);
        return;
      }
      setImported(true);
      setNotice(
        result.alreadyImported
          ? messages.actionPlanAlreadyImported
          : messages.actionPlanImported,
      );
      onChanged?.();
    } catch {
      setError(messages.actionPlanImportFailed);
    } finally {
      setImporting(false);
    }
  }

  const totalBudget = plan
    ? plan.plan.budgetItems.reduce((total, item) => total + item.amount, 0)
    : 0;

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{messages.actionPlanPanelTitle}</Text>
      <Text style={styles.muted}>{messages.actionPlanPanelDescription}</Text>

      <Pressable
        style={[styles.secondaryButton, busy && styles.disabled]}
        onPress={() => void runPlan()}
        disabled={busy}
      >
        {busy ? <ActivityIndicator color={colors.primary} /> : null}
        <Text style={styles.secondaryButtonText}>
          {busy ? messages.actionPlanStarting : messages.actionPlanStart}
        </Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.success}>{notice}</Text> : null}

      {plan ? (
        <View style={styles.reportCard}>
          <View style={styles.reportHeader}>
            <Text style={styles.reportTitle}>{messages.actionPlanReportTitle}</Text>
            <Text style={styles.meta}>
              {new Date(plan.createdAt).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-US',
              )}
            </Text>
          </View>

          <Text style={styles.meta}>
            {messages.aiProviderLabel}: {plan.providerModel}
            {plan.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${plan.estimatedCostUsd.toFixed(6)}`}
            {plan.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </Text>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.actionPlanSummaryLabel}</Text>
            <Text style={styles.summary}>{plan.plan.summary}</Text>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.actionPlanMvpScopeTitle}</Text>
            <View style={styles.scopeCard}>
              <Text style={styles.itemLabel}>{messages.actionPlanValueProposition}</Text>
              <Text style={styles.itemBody}>{plan.plan.mvpScope.valueProposition}</Text>
            </View>
            <View style={styles.scopeCard}>
              <Text style={styles.itemLabel}>{messages.actionPlanTargetCustomer}</Text>
              <Text style={styles.itemBody}>{plan.plan.mvpScope.targetCustomer}</Text>
            </View>
            <View style={styles.scopeCard}>
              <Text style={styles.itemLabel}>{messages.actionPlanCoreFeatures}</Text>
              {plan.plan.mvpScope.coreFeatures.map((feature, index) => (
                <Text key={index} style={styles.listText}>
                  • {feature}
                </Text>
              ))}
            </View>
            <View style={styles.scopeCard}>
              <Text style={styles.itemLabel}>{messages.actionPlanOutOfScope}</Text>
              {plan.plan.mvpScope.outOfScope.map((item, index) => (
                <Text key={index} style={styles.listText}>
                  • {item}
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.actionPlanValidationTitle}</Text>
            {plan.plan.validationTasks.map((task) => (
              <View key={task.day} style={styles.taskCard}>
                <Text style={styles.dayLabel}>
                  {messages.actionPlanDayLabel} {task.day}
                </Text>
                <Text style={styles.itemTitle}>{task.title}</Text>
                <Text style={styles.itemBody}>{task.description}</Text>
                {task.estimatedCostAmount !== null ? (
                  <Text style={styles.meta}>
                    {messages.actionPlanEstimatedCostLabel}:{' '}
                    {formatMoney(task.estimatedCostAmount, plan.plan.currency, locale)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.actionPlanMilestonesTitle}</Text>
            {plan.plan.milestones.map((milestone, index) => (
              <View key={index} style={styles.milestoneCard}>
                <Text style={styles.itemTitle}>{milestone.title}</Text>
                <Text style={styles.meta}>
                  {messages.actionPlanTargetDay}: {milestone.targetDay}
                </Text>
                <Text style={styles.itemBody}>
                  {messages.actionPlanSuccessCriteria}: {milestone.successCriteria}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.actionPlanBudgetTitle}</Text>
            {plan.plan.budgetItems.map((item, index) => (
              <Text key={index} style={styles.listText}>
                <Text style={styles.itemTitle}>{item.category}</Text>:{' '}
                {formatMoney(item.amount, plan.plan.currency, locale)}
                {item.note ? ` — ${item.note}` : ''}
              </Text>
            ))}
            <Text style={styles.totalBudget}>
              {messages.actionPlanBudgetTotal}:{' '}
              {formatMoney(totalBudget, plan.plan.currency, locale)}
            </Text>
          </View>

          <Pressable
            style={[styles.primaryButton, (importing || imported) && styles.disabled]}
            onPress={() => void importPlan()}
            disabled={importing || imported}
          >
            {importing ? <ActivityIndicator color={colors.primaryText} /> : null}
            <Text style={styles.primaryButtonText}>
              {imported
                ? messages.actionPlanImportedLabel
                : importing
                  ? messages.actionPlanImporting
                  : messages.actionPlanImport}
            </Text>
          </Pressable>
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
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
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
  scopeCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    padding: spacing.sm,
    gap: 4,
  },
  itemLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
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
  dayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  taskCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
  },
  milestoneCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.sm,
    gap: 4,
    backgroundColor: colors.background,
  },
  listText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 21,
  },
  totalBudget: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
  },
});
