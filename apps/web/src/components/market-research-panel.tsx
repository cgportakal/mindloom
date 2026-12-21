'use client';

import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { runMarketResearchAction } from '../app/ideas/[id]/market-research-actions';
import {
  DEFAULT_RESEARCH_RADIUS_METERS,
  MAX_RESEARCH_RADIUS_METERS,
  MIN_RESEARCH_RADIUS_METERS,
  type MarketResearchView,
} from '../lib/market-research';
import type { MarketResearchErrorCode } from '../lib/market-research-action-types';

function formatMoney(amount: number, currency: string, locale: 'tr' | 'en'): string {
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

export function MarketResearchPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  initialReport,
  messages,
}: {
  ideaId: string;
  locale: 'tr' | 'en';
  allowAiProcessing: boolean;
  isVault: boolean;
  initialReport: MarketResearchView | null;
  messages: Messages;
}) {
  const router = useRouter();
  const [report, setReport] = useState<MarketResearchView | null>(initialReport);
  const [location, setLocation] = useState(initialReport?.query.location ?? '');
  const [category, setCategory] = useState(initialReport?.query.category ?? '');
  const [radius, setRadius] = useState(
    String(initialReport?.query.radiusMeters ?? DEFAULT_RESEARCH_RADIUS_METERS),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel research-panel">
        <div className="ai-panel-heading">
          <span className="panel-title">{messages.researchPanelTitle}</span>
        </div>
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  function errorForCode(code: MarketResearchErrorCode): string {
    switch (code) {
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
      default:
        return messages.researchFailed;
    }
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
      const result = await runMarketResearchAction({
        ideaId,
        location,
        category,
        radiusMeters: Number(radius),
        locale,
      });
      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }

      setReport(result.report);
      setLocation(result.report.query.location);
      setCategory(result.report.query.category);
      setRadius(String(result.report.query.radiusMeters));
      router.refresh();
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
    <section className="ai-panel research-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.researchPanelTitle}</span>
      </div>
      <p className="status">{messages.researchPanelDescription}</p>

      <form
        className="research-form"
        onSubmit={(event) => {
          event.preventDefault();
          void runResearch();
        }}
      >
        <label className="research-field">
          <span className="status">{messages.researchLocationLabel}</span>
          <input
            className="input"
            value={location}
            maxLength={160}
            placeholder={messages.researchLocationPlaceholder}
            onChange={(event) => setLocation(event.target.value)}
            disabled={busy}
            required
          />
        </label>
        <label className="research-field">
          <span className="status">{messages.researchCategoryLabel}</span>
          <input
            className="input"
            value={category}
            maxLength={160}
            placeholder={messages.researchCategoryPlaceholder}
            onChange={(event) => setCategory(event.target.value)}
            disabled={busy}
            required
          />
        </label>
        <label className="research-field research-field-radius">
          <span className="status">{messages.researchRadiusLabel}</span>
          <input
            className="input"
            type="number"
            min={MIN_RESEARCH_RADIUS_METERS}
            max={MAX_RESEARCH_RADIUS_METERS}
            step={100}
            value={radius}
            onChange={(event) => setRadius(event.target.value)}
            disabled={busy}
          />
        </label>
        <div className="research-submit">
          <button className="button" type="submit" disabled={busy}>
            {busy ? messages.researchStarting : messages.researchStart}
          </button>
        </div>
      </form>

      {error ? <p className="status status-error">{error}</p> : null}

      {report ? (
        <div className="ai-preview research-report">
          <div className="ai-preview-header">
            <span className="ai-preview-title">{messages.researchReportTitle}</span>
            <span className="status">
              {new Date(report.createdAt).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-US',
              )}
            </span>
          </div>

          <div className="status">
            {report.query.location} · {report.query.category} ·{' '}
            {report.query.radiusMeters} m
          </div>

          <div className="ai-meta">
            {messages.aiProviderLabel}: {report.providerModel}
            {report.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${report.estimatedCostUsd.toFixed(6)}`}
            {report.usedStub ? ` · ${messages.researchStubNotice}` : ''}
          </div>

          <div>
            <div className="ai-label">{messages.researchVerdictLabel}</div>
            <p className="ai-summary">{report.report.executiveVerdict.summary}</p>
          </div>

          <div className="research-badges">
            <span className="stage-badge">
              {messages.researchCompetitionScore}:{' '}
              {report.report.executiveVerdict.competitionScore}/10
            </span>
            <span className="stage-badge">
              {messages.researchDensityLabel}: {densityLabel}
            </span>
          </div>

          <div>
            <div className="ai-label">{messages.researchCompetitorsTitle}</div>
            {report.report.localCompetitionSummary.competitors.length === 0 ? (
              <p className="status">{messages.researchCompetitorsEmpty}</p>
            ) : (
              <ul className="research-competitor-list">
                {report.report.localCompetitionSummary.competitors.map((competitor, index) => {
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
                    <li className="research-competitor" key={`${competitor.name}-${index}`}>
                      <strong>{competitor.name}</strong>
                      {meta ? <span className="status">{meta}</span> : null}
                      {competitor.note ? (
                        <span className="research-competitor-note">{competitor.note}</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <div className="ai-label">{messages.researchOpportunityGapsTitle}</div>
            <ol className="research-gap-list">
              {report.report.localCompetitionSummary.opportunityGaps.map((gap, index) => (
                <li key={index}>{gap}</li>
              ))}
            </ol>
          </div>

          <div>
            <div className="ai-label">{messages.researchDemandTrendsTitle}</div>
            <ul className="research-trend-list">
              {report.report.localCompetitionSummary.demandTrends.map((trend, index) => (
                <li key={index}>{trend}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="ai-label">{messages.researchCapitalTitle}</div>
            <p className="research-capital-total">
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
            </p>
            <ul className="research-capital-list">
              {report.report.estimatedCapitalBreakdown.items.map((item, index) => (
                <li key={index}>
                  <strong>{item.category}</strong>: {item.range}
                  {item.note ? ` — ${item.note}` : ''}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="ai-label">{messages.researchRegulatoryTitle}</div>
            <ul className="research-notes-list">
              {report.report.regulatoryAndOperationalNotes.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="ai-label">{messages.researchCitationsTitle}</div>
            <ul className="research-citation-list">
              {report.report.citations.map((citation, index) => (
                <li key={`${citation.url}-${index}`}>
                  <a
                    className="media-download"
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {citation.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
