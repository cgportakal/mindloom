'use client';

import type { AdvisoryBoardReport, AdvisoryPersona } from '@mindloom/ai';
import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  createAdvisoryPivotBranchAction,
  runAdvisoryBoardAction,
} from '../app/ideas/[id]/advisory-board-actions';
import type { AdvisoryBoardView } from '../lib/advisory-board';
import type { AdvisoryBoardErrorCode } from '../lib/advisory-board-action-types';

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

const LEAN_CANVAS_KEYS: Array<{ key: keyof AdvisoryBoardReport['leanCanvas']; label: keyof Messages }> = [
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

export function AdvisoryBoardPanel({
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
  initialReport: AdvisoryBoardView | null;
  messages: Messages;
}) {
  const router = useRouter();
  const [report, setReport] = useState<AdvisoryBoardView | null>(initialReport);
  const [busy, setBusy] = useState(false);
  const [pivotBusy, setPivotBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel advisory-panel">
        <div className="ai-panel-heading">
          <span className="panel-title">{messages.advisoryPanelTitle}</span>
        </div>
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  function errorForCode(code: AdvisoryBoardErrorCode): string {
    switch (code) {
      case 'AI_BLOCKED':
        return messages.aiPrivacyBlocked;
      case 'AI_PROVIDER_NOT_CONFIGURED':
        return messages.aiProviderMissing;
      case 'QUOTA_EXCEEDED':
        return messages.aiQuotaExceeded;
      case 'CONTENT_TOO_LONG':
        return messages.documentTooLong;
      default:
        return messages.advisoryFailed;
    }
  }

  async function runBoard() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await runAdvisoryBoardAction({ ideaId, locale });
      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }
      setReport(result.report);
      router.refresh();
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
      const result = await createAdvisoryPivotBranchAction({
        ideaId,
        pivotIndex: index,
      });
      if (result.status === 'error') {
        setError(messages.advisoryPivotBranchFailed);
        return;
      }
      setNotice(messages.advisoryPivotBranchCreated);
      router.refresh();
    } catch {
      setError(messages.advisoryPivotBranchFailed);
    } finally {
      setPivotBusy(null);
    }
  }

  const swot = report
    ? [
        { label: messages.advisorySwotStrengths, items: report.report.swot.strengths, cls: 'swot-s' },
        { label: messages.advisorySwotWeaknesses, items: report.report.swot.weaknesses, cls: 'swot-w' },
        { label: messages.advisorySwotOpportunities, items: report.report.swot.opportunities, cls: 'swot-o' },
        { label: messages.advisorySwotThreats, items: report.report.swot.threats, cls: 'swot-t' },
      ]
    : [];

  return (
    <section className="ai-panel advisory-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.advisoryPanelTitle}</span>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => void runBoard()}
          disabled={busy}
        >
          {busy ? messages.advisoryStarting : messages.advisoryStart}
        </button>
      </div>
      <p className="status">{messages.advisoryPanelDescription}</p>
      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}

      {report ? (
        <div className="ai-preview advisory-report">
          <div className="ai-preview-header">
            <span className="ai-preview-title">{messages.advisoryReportTitle}</span>
            <span className="status">
              {new Date(report.createdAt).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-US',
              )}
            </span>
          </div>
          <div className="ai-meta">
            {messages.aiProviderLabel}: {report.providerModel}
            {report.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${report.estimatedCostUsd.toFixed(6)}`}
            {report.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </div>

          <div>
            <div className="ai-label">{messages.advisorySummaryLabel}</div>
            <p className="ai-summary">{report.report.executiveSummary}</p>
          </div>

          <div>
            <div className="ai-label">{messages.advisoryPersonasTitle}</div>
            <div className="advisory-persona-grid">
              {report.report.personaReviews.map((review) => (
                <article
                  className={`advisory-persona-card advisory-persona-${review.persona}`}
                  key={review.persona}
                >
                  <span className="advisory-persona-label">
                    {personaLabel(review.persona, messages)}
                  </span>
                  <strong className="advisory-persona-headline">{review.headline}</strong>
                  <p className="advisory-persona-assessment">{review.assessment}</p>
                  <div className="ai-label">{messages.advisoryQuestionsLabel}</div>
                  <ul className="advisory-list">
                    {review.keyQuestions.map((question, index) => (
                      <li key={index}>{question}</li>
                    ))}
                  </ul>
                  <div className="ai-label">{messages.advisoryRecommendationsLabel}</div>
                  <ul className="advisory-list">
                    {review.recommendations.map((recommendation, index) => (
                      <li key={index}>{recommendation}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.advisorySwotTitle}</div>
            <div className="advisory-swot-grid">
              {swot.map((quadrant) => (
                <div className={`advisory-swot-card ${quadrant.cls}`} key={quadrant.cls}>
                  <strong>{quadrant.label}</strong>
                  <ul className="advisory-list">
                    {quadrant.items.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.advisoryLeanCanvasTitle}</div>
            <div className="advisory-canvas-grid">
              {LEAN_CANVAS_KEYS.map((box) => (
                <div className="advisory-canvas-box" key={box.key}>
                  <strong>{messages[box.label]}</strong>
                  <p>{report.report.leanCanvas[box.key]}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.advisoryRiskPivotsTitle}</div>
            <div className="advisory-pivot-list">
              {report.report.riskPivots.map((item, index) => (
                <article className="advisory-pivot-card" key={index}>
                  <div>
                    <span className="ai-label">{messages.advisoryRiskLabel}</span>
                    <p>{item.risk}</p>
                  </div>
                  <div>
                    <span className="ai-label">{messages.advisoryMitigationLabel}</span>
                    <p>{item.mitigation}</p>
                  </div>
                  <div>
                    <span className="ai-label">{messages.advisoryPivotLabel}</span>
                    <p>{item.pivot}</p>
                  </div>
                  <div className="ai-actions">
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => void createPivotBranch(index)}
                      disabled={pivotBusy !== null}
                    >
                      {pivotBusy === index
                        ? messages.advisoryPivotBranchCreating
                        : messages.advisoryCreatePivotBranch}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
