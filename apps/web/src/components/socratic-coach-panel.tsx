'use client';

import { SOCRATIC_DIMENSIONS } from '@mindloom/ai';
import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  startSocraticSession,
  submitSocraticAnswer,
} from '../app/ideas/[id]/socratic-actions';
import type { SocraticErrorCode } from '../lib/socratic-action-types';
import {
  MAX_SOCRATIC_ANSWER_LENGTH,
  SOCRATIC_DIMENSION_LABEL_KEYS,
  type SocraticSessionView,
} from '../lib/socratic';

type BusyState = 'idle' | 'starting' | 'submitting';

export function SocraticCoachPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  initialSession,
  messages,
}: {
  ideaId: string;
  locale: 'tr' | 'en';
  allowAiProcessing: boolean;
  isVault: boolean;
  initialSession: SocraticSessionView | null;
  messages: Messages;
}) {
  const router = useRouter();
  const [session, setSession] = useState<SocraticSessionView | null>(initialSession);
  const [answer, setAnswer] = useState('');
  const [applyToDocument, setApplyToDocument] = useState(true);
  const [busy, setBusy] = useState<BusyState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel socratic-panel">
        <div className="ai-panel-heading">
          <span className="panel-title">{messages.socraticCoachTitle}</span>
        </div>
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  function errorForCode(code: SocraticErrorCode): string {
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
        return messages.documentTooLong;
      case 'EMPTY_ANSWER':
        return messages.socraticEmptyAnswer;
      case 'ANSWER_TOO_LONG':
        return messages.socraticAnswerTooLong;
      case 'SESSION_NOT_FOUND':
        return messages.socraticSessionNotFound;
      case 'SESSION_COMPLETE':
        return messages.socraticSessionComplete;
      default:
        return messages.socraticFailed;
    }
  }

  async function startSession() {
    if (busy !== 'idle') {
      return;
    }

    setBusy('starting');
    setError(null);
    setNotice(null);

    try {
      const result = await startSocraticSession(ideaId, locale);
      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }

      setSession(result.session);
      if (!result.persisted) {
        setNotice(messages.socraticPersistenceMissing);
      }
      router.refresh();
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
      const result = await submitSocraticAnswer({
        ideaId,
        sessionId: session.id,
        answer: text,
        applyToDocument,
        locale,
      });

      if (result.status === 'error') {
        setError(errorForCode(result.code));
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
      router.refresh();
    } catch {
      setError(messages.socraticFailed);
    } finally {
      setBusy('idle');
    }
  }

  return (
    <section className="ai-panel socratic-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.socraticCoachTitle}</span>
        {!session ? (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => void startSession()}
            disabled={busy !== 'idle'}
          >
            {busy === 'starting' ? messages.socraticStarting : messages.socraticStart}
          </button>
        ) : null}
        {session?.status === 'complete' ? (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => void startSession()}
            disabled={busy !== 'idle'}
          >
            {busy === 'starting' ? messages.socraticStarting : messages.socraticNewSession}
          </button>
        ) : null}
      </div>

      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}

      {session ? (
        <div className="socratic-body">
          <div className="socratic-progress-header">
            <span className="status">
              {messages.socraticProgressLabel}: {session.completenessScore}%
            </span>
          </div>
          <div
            className="socratic-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={session.completenessScore}
          >
            <div
              className="socratic-progress-fill"
              style={{ width: `${session.completenessScore}%` }}
            />
          </div>

          <div className="socratic-dimension-grid">
            {SOCRATIC_DIMENSIONS.map((dimension) => {
              const missing = session.missingDimensions.includes(dimension);
              return (
                <span
                  className={
                    missing
                      ? 'socratic-dimension socratic-dimension-missing'
                      : 'socratic-dimension socratic-dimension-covered'
                  }
                  key={dimension}
                >
                  {missing ? '' : '✓ '}
                  {messages[SOCRATIC_DIMENSION_LABEL_KEYS[dimension]]}
                </span>
              );
            })}
          </div>

          {session.status === 'complete' || !session.pending ? (
            <p className="status status-success">{messages.socraticComplete}</p>
          ) : (
            <div className="socratic-question">
              <div className="ai-label">{messages.socraticQuestionLabel}</div>
              <p className="socratic-question-text">{session.pending.question}</p>

              {session.pending.suggestions.length > 0 ? (
                <div>
                  <div className="ai-label">{messages.socraticSuggestionsLabel}</div>
                  <div className="socratic-suggestions">
                    {session.pending.suggestions.map((suggestion, index) => (
                      <button
                        className="button button-secondary socratic-suggestion"
                        type="button"
                        key={`${index}-${suggestion}`}
                        onClick={() => void submitAnswer(suggestion)}
                        disabled={busy !== 'idle'}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <label className="status" htmlFor="socratic-answer">
                {messages.socraticAnswerLabel}
              </label>
              <textarea
                id="socratic-answer"
                className="textarea socratic-answer"
                value={answer}
                maxLength={MAX_SOCRATIC_ANSWER_LENGTH}
                placeholder={messages.socraticAnswerPlaceholder}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={busy !== 'idle'}
              />

              <label className="socratic-checkbox">
                <input
                  type="checkbox"
                  checked={applyToDocument}
                  onChange={(event) => setApplyToDocument(event.target.checked)}
                  disabled={busy !== 'idle'}
                />
                <span>{messages.socraticApplyToDocument}</span>
              </label>

              <div className="ai-actions">
                <button
                  className="button"
                  type="button"
                  onClick={() => void submitAnswer()}
                  disabled={busy !== 'idle' || !answer.trim()}
                >
                  {busy === 'submitting'
                    ? messages.socraticAnswerSubmitting
                    : messages.socraticAnswerSubmit}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
