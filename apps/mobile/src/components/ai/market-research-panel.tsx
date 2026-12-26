import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Messages } from '@mindloom/shared';
import { colors, spacing } from '@mindloom/ui-tokens';
import {
  runMobileMarketResearch,
  type MarketResearchView,
  type MobileAiLocale,
} from '../../api/mobile-ai';

const DEFAULT_RADIUS_METERS = '1500';
const MAX_FIELD_LENGTH = 160;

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

function priceLevelLabel(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const labels: Record<string, string> = {
    PRICE_LEVEL_FREE: '—',
    PRICE_LEVEL_INEXPENSIVE: '$',
    PRICE_LEVEL_MODERATE: '$$',
    PRICE_LEVEL_EXPENSIVE: '$$$',
    PRICE_LEVEL_VERY_EXPENSIVE: '$$$$',
  };
  return labels[value] ?? value;
}

function errorForCode(code: string, messages: Messages): string {
  switch (code) {
    case 'UNAUTHENTICATED':
      return messages.mobileAuthRequired;
    case 'INVALID_REQUEST':
    case 'INVALID_INPUT':
      return messages.researchInvalidInput;
    case 'AI_BLOCKED':
      return messages.aiPrivacyBlocked;
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return messages.aiProviderMissing;
    case 'QUOTA_EXCEEDED':
      return messages.aiQuotaExceeded;
    case 'TOOL_NOT_CONFIGURED':
      return messages.researchToolNotConfigured;
    case 'TOOL_FAILED':
      return messages.researchToolFailed;
    case 'NO_EVIDENCE':
      return messages.researchNoEvidence;
    case 'CONTENT_TOO_LONG':
      return messages.documentTooLong;
    case 'EMPTY_CONTENT':
      return messages.aiEmptyContent;
    case 'WEB_URL_MISSING':
      return messages.mobileAiWebUrlMissing;
    case 'NETWORK_ERROR':
      return messages.mobileAiNetworkError;
    default:
      return messages.researchFailed;
  }
}

export function MarketResearchPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  messages,
}: {
  ideaId: string;
  locale: MobileAiLocale;
  allowAiProcessing: boolean;
  isVault: boolean;
  messages: Messages;
}) {
  const [report, setReport] = useState<MarketResearchView | null>(null);
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');
  const [radius, setRadius] = useState(DEFAULT_RADIUS_METERS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <View style={styles.panel}>
        <Text style={styles.title}>{messages.researchPanelTitle}</Text>
        <Text style={styles.muted}>{messages.aiPrivacyBlocked}</Text>
      </View>
    );
  }

  async function runResearch() {
    if (busy) {
      return;
    }
    if (!location.trim() || !category.trim()) {
      setError(messages.researchInvalidInput);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await runMobileMarketResearch({
        ideaId,
        location,
        category,
        radiusMeters: Number(radius),
        locale,
      });
      if (result.status === 'error') {
        setError(errorForCode(result.code, messages));
        return;
      }
      setReport(result.report);
      setLocation(result.report.query.location);
      setCategory(result.report.query.category);
      setRadius(String(result.report.query.radiusMeters));
    } catch {
      setError(messages.researchFailed);
    } finally {
      setBusy(false);
    }
  }

  const densityLabel =
    report?.report.localCompetitionSummary.density === 'low'
      ? messages.researchDensityLow
      : report?.report.localCompetitionSummary.density === 'medium'
        ? messages.researchDensityMedium
        : messages.researchDensitySaturated;

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{messages.researchPanelTitle}</Text>
      <Text style={styles.muted}>{messages.researchPanelDescription}</Text>

      <View style={styles.field}>
        <Text style={styles.fieldLabel}>{messages.researchLocationLabel}</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder={messages.researchLocationPlaceholder}
          placeholderTextColor={colors.mutedText}
          maxLength={MAX_FIELD_LENGTH}
          editable={!busy}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.fieldLabel}>{messages.researchCategoryLabel}</Text>
        <TextInput
          style={styles.input}
          value={category}
          onChangeText={setCategory}
          placeholder={messages.researchCategoryPlaceholder}
          placeholderTextColor={colors.mutedText}
          maxLength={MAX_FIELD_LENGTH}
          editable={!busy}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.fieldLabel}>{messages.researchRadiusLabel}</Text>
        <TextInput
          style={styles.input}
          value={radius}
          onChangeText={setRadius}
          keyboardType="number-pad"
          editable={!busy}
        />
      </View>

      <Pressable
        style={[styles.primaryButton, busy && styles.disabled]}
        onPress={() => void runResearch()}
        disabled={busy}
      >
        {busy ? <ActivityIndicator color={colors.primaryText} /> : null}
        <Text style={styles.primaryButtonText}>
          {busy ? messages.researchStarting : messages.researchStart}
        </Text>
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {report ? (
        <View style={styles.reportCard}>
          <View style={styles.reportHeader}>
            <Text style={styles.reportTitle}>{messages.researchReportTitle}</Text>
            <Text style={styles.meta}>
              {new Date(report.createdAt).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}
            </Text>
          </View>

          <Text style={styles.meta}>
            {report.query.location} · {report.query.category} · {report.query.radiusMeters} m
          </Text>
          <Text style={styles.meta}>
            {messages.aiProviderLabel}: {report.providerModel}
            {report.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${report.estimatedCostUsd.toFixed(6)}`}
            {report.usedStub ? ` · ${messages.researchStubNotice}` : ''}
          </Text>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchVerdictLabel}</Text>
            <Text style={styles.summary}>{report.report.executiveVerdict.summary}</Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {messages.researchCompetitionScore}:{' '}
                {report.report.executiveVerdict.competitionScore}/10
              </Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {messages.researchDensityLabel}: {densityLabel}
              </Text>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchCompetitorsTitle}</Text>
            {report.report.localCompetitionSummary.competitors.length === 0 ? (
              <Text style={styles.muted}>{messages.researchCompetitorsEmpty}</Text>
            ) : (
              report.report.localCompetitionSummary.competitors.map((competitor, index) => {
                const price = priceLevelLabel(competitor.priceLevel);
                const meta = [
                  competitor.rating === null ? null : `★ ${competitor.rating}`,
                  competitor.reviewCount === null
                    ? null
                    : `${competitor.reviewCount} ${messages.researchReviewCount}`,
                  price,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <View key={`${competitor.name}-${index}`} style={styles.listItem}>
                    <Text style={styles.itemTitle}>{competitor.name}</Text>
                    {meta ? <Text style={styles.meta}>{meta}</Text> : null}
                    {competitor.note ? (
                      <Text style={styles.itemBody}>{competitor.note}</Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchOpportunityGapsTitle}</Text>
            {report.report.localCompetitionSummary.opportunityGaps.map((gap, index) => (
              <Text key={index} style={styles.listText}>
                {index + 1}. {gap}
              </Text>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchDemandTrendsTitle}</Text>
            {report.report.localCompetitionSummary.demandTrends.map((trend, index) => (
              <Text key={index} style={styles.listText}>
                • {trend}
              </Text>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchCapitalTitle}</Text>
            <Text style={styles.capitalTotal}>
              {formatMoney(
                report.report.estimatedCapitalBreakdown.minAmount,
                report.report.estimatedCapitalBreakdown.currency,
                locale,
              )}{' '}
              –{' '}
              {formatMoney(
                report.report.estimatedCapitalBreakdown.maxAmount,
                report.report.estimatedCapitalBreakdown.currency,
                locale,
              )}
            </Text>
            {report.report.estimatedCapitalBreakdown.items.map((item, index) => (
              <Text key={index} style={styles.listText}>
                <Text style={styles.itemTitle}>{item.category}</Text>: {item.range}
                {item.note ? ` — ${item.note}` : ''}
              </Text>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchRegulatoryTitle}</Text>
            {report.report.regulatoryAndOperationalNotes.map((note, index) => (
              <Text key={index} style={styles.listText}>
                • {note}
              </Text>
            ))}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.fieldLabel}>{messages.researchCitationsTitle}</Text>
            {report.report.citations.map((citation, index) => (
              <Pressable
                key={`${citation.url}-${index}`}
                onPress={() => {
                  void Linking.openURL(citation.url);
                }}
              >
                <Text style={styles.citation}>{citation.title}</Text>
              </Pressable>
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
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedText,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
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
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  badge: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: colors.background,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  listItem: {
    gap: 2,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
  capitalTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  citation: {
    fontSize: 14,
    color: colors.primary,
    textDecorationLine: 'underline',
    lineHeight: 21,
  },
});
