import {
  ActionPlanSchema,
  type ActionPlan,
  type ActionPlanResult,
} from '@mindloom/ai';
import { getMessages } from '@mindloom/shared';

export interface ActionPlanAnalysisRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  requested_by: string;
  analysis_type: 'action_plan_mvp';
  status: 'completed';
  provider_model: string;
  billing_source: 'platform_credit' | 'user_byok';
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: ActionPlan & {
    research_analysis_id: string | null;
    advisory_analysis_id: string | null;
    locale: 'tr' | 'en';
    generated_at: string;
  };
  completed_at: string;
}

export interface ActionPlanView {
  id: string;
  plan: ActionPlan;
  providerModel: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
  researchAnalysisId: string | null;
  advisoryAnalysisId: string | null;
  locale: 'tr' | 'en';
  createdAt: string;
}

export interface ProjectTaskInsertRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  title: string;
  description_md: string;
  status: 'todo';
  priority: number;
  estimated_cost_amount: number | null;
  due_date: string | null;
  sort_order: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function formatActionPlanMoney(
  amount: number,
  currency: string,
  locale: 'tr' | 'en',
): string {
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

export function actionPlanBudgetTotal(plan: ActionPlan): number {
  return plan.budgetItems.reduce((total, item) => total + item.amount, 0);
}

export function addDaysToDateString(baseDate: string, days: number): string {
  const date = new Date(`${baseDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function actionPlanMarker(analysisId: string): string {
  return `[plan:${analysisId}]`;
}

export function stripActionPlanMarker(text: string | null | undefined): string {
  return (text ?? '')
    .replace(/\[plan:[0-9a-f-]+\]/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildProjectTaskRowsFromPlan(params: {
  analysisId: string;
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  plan: ActionPlan;
  locale: 'tr' | 'en';
  baseDate: string;
}): ProjectTaskInsertRow[] {
  const messages = getMessages(params.locale);
  const marker = actionPlanMarker(params.analysisId);
  const rows: ProjectTaskInsertRow[] = [];
  let sortOrder = 0;

  for (const task of params.plan.validationTasks) {
    const descriptionParts = [task.description, marker];

    rows.push({
      workspace_id: params.workspaceId,
      node_id: params.nodeId,
      branch_id: params.branchId,
      title: `${messages.actionPlanDayLabel} ${task.day}: ${task.title}`.slice(0, 200),
      description_md: descriptionParts.join('\n\n'),
      status: 'todo',
      priority: task.priority,
      estimated_cost_amount: task.estimatedCostAmount,
      due_date: addDaysToDateString(params.baseDate, task.day - 1),
      sort_order: sortOrder++,
    });
  }

  for (const milestone of params.plan.milestones) {
    rows.push({
      workspace_id: params.workspaceId,
      node_id: params.nodeId,
      branch_id: params.branchId,
      title: `${messages.actionPlanMilestoneTaskPrefix}: ${milestone.title}`.slice(0, 200),
      description_md: [
        `${messages.actionPlanTargetDay}: ${milestone.targetDay}`,
        `${messages.actionPlanSuccessCriteria}: ${milestone.successCriteria}`,
        marker,
      ].join('\n\n'),
      status: 'todo',
      priority: 2,
      estimated_cost_amount: null,
      due_date: addDaysToDateString(params.baseDate, milestone.targetDay - 1),
      sort_order: sortOrder++,
    });
  }

  for (const item of params.plan.budgetItems) {
    rows.push({
      workspace_id: params.workspaceId,
      node_id: params.nodeId,
      branch_id: params.branchId,
      title: `${messages.actionPlanBudgetTaskPrefix}: ${item.category}`.slice(0, 200),
      description_md: [
        item.note,
        `${messages.actionPlanBudgetAmountLabel}: ${formatActionPlanMoney(
          item.amount,
          params.plan.currency,
          params.locale,
        )}`,
        marker,
      ]
        .filter(Boolean)
        .join('\n\n'),
      status: 'todo',
      priority: 3,
      estimated_cost_amount: item.amount,
      due_date: null,
      sort_order: sortOrder++,
    });
  }

  return rows;
}

export function buildActionPlanMarkdown(plan: ActionPlan): string {
  const lines: string[] = [
    '# MVP ve Doğrulama Planı',
    '',
    plan.summary,
    '',
    '## MVP kapsamı',
    `- Değer önerisi: ${plan.mvpScope.valueProposition}`,
    `- Hedef müşteri: ${plan.mvpScope.targetCustomer}`,
    `- Çekirdek özellikler: ${plan.mvpScope.coreFeatures.join(' | ')}`,
    `- Kapsam dışı: ${plan.mvpScope.outOfScope.join(' | ')}`,
    '',
    '## İlk 7 günlük doğrulama görevleri',
    ...plan.validationTasks.map(
      (task) => `- Gün ${task.day}: ${task.title} — ${task.description}`,
    ),
    '',
    '## Kilometre taşları',
    ...plan.milestones.map(
      (milestone) =>
        `- ${milestone.title} (gün ${milestone.targetDay}): ${milestone.successCriteria}`,
    ),
    '',
    '## Bütçe kalemleri',
    ...plan.budgetItems.map(
      (item) =>
        `- ${item.category}: ${item.amount} ${plan.currency}${item.note ? ` — ${item.note}` : ''}`,
    ),
    '',
  ];

  return lines.join('\n');
}

export function buildActionPlanAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  result: ActionPlanResult;
  researchAnalysisId: string | null;
  advisoryAnalysisId: string | null;
  locale: 'tr' | 'en';
  at?: string;
}): ActionPlanAnalysisRow {
  const generatedAt = params.at ?? new Date().toISOString();

  return {
    workspace_id: params.workspaceId,
    node_id: params.nodeId,
    branch_id: params.branchId,
    requested_by: params.userId,
    analysis_type: 'action_plan_mvp',
    status: 'completed',
    provider_model: params.result.model,
    billing_source: params.result.billingSource,
    prompt_tokens: params.result.usage.promptTokens,
    completion_tokens: params.result.usage.completionTokens,
    estimated_cost_usd: params.result.estimatedCostUsd ?? 0,
    result_markdown: buildActionPlanMarkdown(params.result.plan),
    result_structured: {
      ...params.result.plan,
      research_analysis_id: params.researchAnalysisId,
      advisory_analysis_id: params.advisoryAnalysisId,
      locale: params.locale,
      generated_at: generatedAt,
    },
    completed_at: generatedAt,
  };
}

export function parseStoredActionPlanRow(row: unknown): ActionPlanView | null {
  if (
    !isRecord(row) ||
    typeof row.id !== 'string' ||
    typeof row.created_at !== 'string' ||
    !isRecord(row.result_structured)
  ) {
    return null;
  }

  const structured = row.result_structured;
  const parsed = ActionPlanSchema.safeParse(structured);
  if (!parsed.success) {
    return null;
  }

  const providerModel = typeof row.provider_model === 'string' ? row.provider_model : '';
  const rawCost = row.estimated_cost_usd;
  const estimatedCostUsd =
    typeof rawCost === 'number' && Number.isFinite(rawCost)
      ? rawCost
      : typeof rawCost === 'string' && rawCost.trim() && Number.isFinite(Number(rawCost))
        ? Number(rawCost)
        : null;

  return {
    id: row.id,
    plan: parsed.data,
    providerModel,
    estimatedCostUsd,
    usedStub: providerModel === 'stub-deterministic',
    researchAnalysisId:
      typeof structured.research_analysis_id === 'string'
        ? structured.research_analysis_id
        : null,
    advisoryAnalysisId:
      typeof structured.advisory_analysis_id === 'string'
        ? structured.advisory_analysis_id
        : null,
    locale: structured.locale === 'en' ? 'en' : 'tr',
    createdAt: row.created_at,
  };
}
