'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Layer1Enrichment } from '@mindloom/ai';
import type { Messages } from '@mindloom/shared';
import {
  applyIdeaEnrichment,
  previewIdeaEnrichment,
} from '../app/ideas/[id]/ai-actions';
import type {
  AiPreviewErrorCode,
  AiPreviewState,
  ApplyEnrichmentErrorCode,
} from '../lib/ai-action-types';

type SuccessPreview = Extract<AiPreviewState, { status: 'success' }>;

const NODE_TYPE_KEYS: Record<Layer1Enrichment['nodeType'], keyof Messages> = {
  business_idea: 'aiNodeTypeBusinessIdea',
  app_idea: 'aiNodeTypeAppIdea',
  media_item: 'aiNodeTypeMediaItem',
  person_note: 'aiNodeTypePersonNote',
  quick_thought: 'aiNodeTypeQuickThought',
};

export function AiEnrichPanel({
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
  const [pending, startTransition] = useTransition();
  const [preview, setPreview] = useState<SuccessPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function previewError(code: AiPreviewErrorCode): string {
    switch (code) {
      case 'AI_BLOCKED':
        return messages.aiPrivacyBlocked;
      case 'AI_PROVIDER_NOT_CONFIGURED':
        return messages.aiProviderMissing;
      case 'QUOTA_EXCEEDED':
        return messages.aiQuotaExceeded;
      case 'EMPTY_CONTENT':
        return messages.aiEmptyContent;
      case 'CONTENT_TOO_LONG':
        return messages.aiContentTooLong;
      case 'NOT_FOUND':
        return messages.aiEnrichFailed;
      default:
        return messages.aiEnrichFailed;
    }
  }

  function applyError(code: ApplyEnrichmentErrorCode): string {
    switch (code) {
      case 'AI_BLOCKED':
        return messages.aiPrivacyBlocked;
      case 'INVALID_TITLE':
        return messages.aiInvalidTitle;
      case 'INVALID_TAGS':
        return messages.aiInvalidTags;
      default:
        return messages.aiApplyFailed;
    }
  }

  function requestPreview() {
    setError(null);
    setNotice(null);
    setPreview(null);

    startTransition(async () => {
      const result = await previewIdeaEnrichment(ideaId, locale);
      if (result.status === 'error') {
        setError(previewError(result.code));
        return;
      }

      setPreview(result);
      if (!result.persisted) {
        setNotice(messages.aiPersistenceMissing);
      }
    });
  }

  function applyPreview() {
    if (!preview) {
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await applyIdeaEnrichment(
        ideaId,
        preview.preview.title,
        preview.preview.tags,
        locale,
      );

      if (result.status === 'error') {
        setError(applyError(result.code));
        return;
      }

      setPreview(null);
      setNotice(messages.aiApplied);
      router.refresh();
    });
  }

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel">
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  return (
    <section className="ai-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.aiPanelTitle}</span>
        <button className="button button-secondary" type="button" onClick={requestPreview} disabled={pending}>
          {pending ? messages.aiEnriching : messages.aiEnrich}
        </button>
      </div>

      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}

      {preview ? (
        <div className="ai-preview">
          <div className="ai-preview-header">
            <span className="ai-preview-title">{preview.preview.title}</span>
            <span className="stage-badge">
              {messages[NODE_TYPE_KEYS[preview.preview.nodeType]]}
            </span>
          </div>

          <p className="ai-summary">{preview.preview.summary}</p>

          {preview.preview.tags.length > 0 ? (
            <div>
              <div className="ai-label">{messages.aiTagsLabel}</div>
              <div className="ai-tag-row">
                {preview.preview.tags.map((tag) => (
                  <span className="ai-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {preview.preview.questions.length > 0 ? (
            <div>
              <div className="ai-label">{messages.aiQuestionsLabel}</div>
              <ol className="ai-question-list">
                {preview.preview.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="ai-meta">
            {messages.aiProviderLabel}: {preview.provider} · {preview.model} ·{' '}
            {messages.aiCostLabel}:{' '}
            {preview.estimatedCostUsd === null
              ? '—'
              : `$${preview.estimatedCostUsd.toFixed(6)}`}
            {preview.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </div>

          <div className="ai-actions">
            <button className="button" type="button" onClick={applyPreview} disabled={pending}>
              {messages.aiApply}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setPreview(null)}
              disabled={pending}
            >
              {messages.aiDiscard}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
