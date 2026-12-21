'use client';

import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  applyDocumentSynthesis,
  previewDocumentSynthesis,
} from '../app/ideas/[id]/synthesis-actions';
import { diffLines } from '../lib/diff';
import type { SynthesisErrorCode, SynthesisPreviewState } from '../lib/synthesis-action-types';
import { versionLabel } from '../lib/versioning';

type SuccessPreview = Extract<SynthesisPreviewState, { status: 'success' }>;
type BusyState = 'idle' | 'previewing' | 'applying';

export function DocumentSynthesisPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  messages,
}: {
  ideaId: string;
  locale: 'tr' | 'en';
  allowAiProcessing: boolean;
  isVault: boolean;
  messages: Messages;
}) {
  const router = useRouter();
  const [preview, setPreview] = useState<SuccessPreview | null>(null);
  const [busy, setBusy] = useState<BusyState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel synthesis-panel">
        <div className="ai-panel-heading">
          <span className="panel-title">{messages.synthesisPanelTitle}</span>
        </div>
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  function errorForCode(code: SynthesisErrorCode): string {
    switch (code) {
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
      default:
        return messages.synthesisFailed;
    }
  }

  async function requestPreview() {
    if (busy !== 'idle') {
      return;
    }

    setBusy('previewing');
    setError(null);
    setNotice(null);

    try {
      const result = await previewDocumentSynthesis(ideaId, locale);
      if (result.status === 'error') {
        setPreview(null);
        setError(errorForCode(result.code));
        return;
      }
      setPreview(result);
    } catch {
      setError(messages.synthesisFailed);
    } finally {
      setBusy('idle');
    }
  }

  async function applyPreview() {
    if (!preview || busy !== 'idle') {
      return;
    }

    setBusy('applying');
    setError(null);
    setNotice(null);

    try {
      const result = await applyDocumentSynthesis({
        ideaId,
        analysisId: preview.preview.analysisId,
      });
      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }

      setPreview(null);
      setNotice(messages.synthesisApplied);
      router.refresh();
    } catch {
      setError(messages.synthesisFailed);
    } finally {
      setBusy('idle');
    }
  }

  const diffRows = preview
    ? diffLines(preview.preview.currentContent, preview.preview.synthesizedContent)
    : [];

  return (
    <section className="ai-panel synthesis-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.synthesisPanelTitle}</span>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => void requestPreview()}
          disabled={busy !== 'idle'}
        >
          {busy === 'previewing' ? messages.synthesisStarting : messages.synthesisStart}
        </button>
      </div>

      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}

      {preview ? (
        <div className="ai-preview synthesis-preview">
          <div className="ai-preview-header">
            <span className="ai-preview-title">{messages.synthesisPreviewTitle}</span>
            <span className="stage-badge">
              {versionLabel(preview.preview.currentVersionNumber)} →{' '}
              {versionLabel(preview.preview.currentVersionNumber + 1)}
            </span>
          </div>

          <div className="status">
            {messages.synthesisSourceCount}: {preview.preview.sourceEntryCount}
          </div>

          <div>
            <div className="ai-label">{messages.synthesisSummaryLabel}</div>
            <p className="ai-summary">{preview.preview.changeSummary}</p>
          </div>

          <div>
            <div className="ai-label">{messages.synthesisDiffLabel}</div>
            <div className="diff-list synthesis-diff">
              {diffRows.map((row, index) => (
                <div className={`diff-row diff-${row.type}`} key={`${row.type}-${index}`}>
                  <span className="diff-sign">
                    {row.type === 'added' ? '+' : row.type === 'removed' ? '−' : ' '}
                  </span>
                  <span>{row.text || ' '}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ai-meta">
            {messages.aiProviderLabel}: {preview.provider} · {preview.model} ·{' '}
            {messages.aiCostLabel}:{' '}
            {preview.estimatedCostUsd === null
              ? '—'
              : `$${preview.estimatedCostUsd.toFixed(6)}`}
            {preview.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </div>

          <div className="ai-actions">
            <button
              className="button"
              type="button"
              onClick={() => void applyPreview()}
              disabled={busy !== 'idle'}
            >
              {busy === 'applying' ? messages.synthesisApplying : messages.synthesisApply}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setPreview(null)}
              disabled={busy !== 'idle'}
            >
              {messages.aiDiscard}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
