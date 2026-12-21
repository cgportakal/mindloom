'use client';

import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  importActionPlanToProjectTasks,
  runActionPlanAction,
} from '../app/ideas/[id]/action-plan-actions';
import {
  actionPlanBudgetTotal,
  formatActionPlanMoney,
  type ActionPlanView,
} from '../lib/action-plan';
import type { ActionPlanErrorCode } from '../lib/action-plan-action-types';

export function ActionPlanPanel({
  ideaId,
  locale,
  allowAiProcessing,
  isVault,
  initialPlan,
  initialImported,
  messages,
}: {
  ideaId: string;
  locale: 'tr' | 'en';
  allowAiProcessing: boolean;
  isVault: boolean;
  initialPlan: ActionPlanView | null;
  initialImported: boolean;
  messages: Messages;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<ActionPlanView | null>(initialPlan);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(initialImported);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isVault || !allowAiProcessing) {
    return (
      <section className="ai-panel action-plan-panel">
        <div className="ai-panel-heading">
          <span className="panel-title">{messages.actionPlanPanelTitle}</span>
        </div>
        <p className="status">{messages.aiPrivacyBlocked}</p>
      </section>
    );
  }

  function errorForCode(code: ActionPlanErrorCode): string {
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
        return messages.actionPlanFailed;
    }
  }

  async function runPlan() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await runActionPlanAction({ ideaId, locale });
      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }
      setPlan(result.plan);
      setImported(false);
      router.refresh();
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
      const result = await importActionPlanToProjectTasks({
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
      router.refresh();
    } catch {
      setError(messages.actionPlanImportFailed);
    } finally {
      setImporting(false);
    }
  }

  const totalBudget = plan ? actionPlanBudgetTotal(plan.plan) : 0;

  return (
    <section className="ai-panel action-plan-panel">
      <div className="ai-panel-heading">
        <span className="panel-title">{messages.actionPlanPanelTitle}</span>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => void runPlan()}
          disabled={busy}
        >
          {busy ? messages.actionPlanStarting : messages.actionPlanStart}
        </button>
      </div>
      <p className="status">{messages.actionPlanPanelDescription}</p>
      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}

      {plan ? (
        <div className="ai-preview action-plan-report">
          <div className="ai-preview-header">
            <span className="ai-preview-title">{messages.actionPlanReportTitle}</span>
            <span className="status">
              {new Date(plan.createdAt).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-US',
              )}
            </span>
          </div>
          <div className="ai-meta">
            {messages.aiProviderLabel}: {plan.providerModel}
            {plan.estimatedCostUsd === null
              ? ''
              : ` · ${messages.aiCostLabel}: $${plan.estimatedCostUsd.toFixed(6)}`}
            {plan.usedStub ? ` · ${messages.aiStubNotice}` : ''}
          </div>

          <div>
            <div className="ai-label">{messages.actionPlanSummaryLabel}</div>
            <p className="ai-summary">{plan.plan.summary}</p>
          </div>

          <div>
            <div className="ai-label">{messages.actionPlanMvpScopeTitle}</div>
            <div className="action-plan-scope">
              <div>
                <strong>{messages.actionPlanValueProposition}</strong>
                <p>{plan.plan.mvpScope.valueProposition}</p>
              </div>
              <div>
                <strong>{messages.actionPlanTargetCustomer}</strong>
                <p>{plan.plan.mvpScope.targetCustomer}</p>
              </div>
              <div>
                <strong>{messages.actionPlanCoreFeatures}</strong>
                <ul className="advisory-list">
                  {plan.plan.mvpScope.coreFeatures.map((feature, index) => (
                    <li key={index}>{feature}</li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>{messages.actionPlanOutOfScope}</strong>
                <ul className="advisory-list">
                  {plan.plan.mvpScope.outOfScope.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.actionPlanValidationTitle}</div>
            <div className="action-plan-task-list">
              {plan.plan.validationTasks.map((task) => (
                <div className="action-plan-task" key={task.day}>
                  <span className="action-plan-day">
                    {messages.actionPlanDayLabel} {task.day}
                  </span>
                  <strong>{task.title}</strong>
                  <p>{task.description}</p>
                  {task.estimatedCostAmount !== null ? (
                    <span className="status">
                      {messages.actionPlanEstimatedCostLabel}:{' '}
                      {formatActionPlanMoney(
                        task.estimatedCostAmount,
                        plan.plan.currency,
                        locale,
                      )}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.actionPlanMilestonesTitle}</div>
            <div className="action-plan-milestones">
              {plan.plan.milestones.map((milestone, index) => (
                <div className="action-plan-milestone" key={index}>
                  <strong>{milestone.title}</strong>
                  <span className="status">
                    {messages.actionPlanTargetDay}: {milestone.targetDay}
                  </span>
                  <p>
                    {messages.actionPlanSuccessCriteria}: {milestone.successCriteria}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="ai-label">{messages.actionPlanBudgetTitle}</div>
            <ul className="advisory-list">
              {plan.plan.budgetItems.map((item, index) => (
                <li key={index}>
                  <strong>{item.category}</strong>:{' '}
                  {formatActionPlanMoney(item.amount, plan.plan.currency, locale)}
                  {item.note ? ` — ${item.note}` : ''}
                </li>
              ))}
            </ul>
            <p className="action-plan-budget-total">
              {messages.actionPlanBudgetTotal}:{' '}
              {formatActionPlanMoney(totalBudget, plan.plan.currency, locale)}
            </p>
          </div>

          <div className="ai-actions">
            <button
              className="button"
              type="button"
              onClick={() => void importPlan()}
              disabled={importing || imported}
            >
              {imported
                ? messages.actionPlanImportedLabel
                : importing
                  ? messages.actionPlanImporting
                  : messages.actionPlanImport}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
