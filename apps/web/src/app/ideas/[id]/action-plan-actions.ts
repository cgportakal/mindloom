'use server';

import {
  AiGatewayError,
  runActionPlanMvp,
  type EnrichmentProvider,
} from '@mindloom/ai';
import type { Locale } from '@mindloom/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import {
  actionPlanMarker,
  buildActionPlanAnalysisRow,
  buildProjectTaskRowsFromPlan,
  parseStoredActionPlanRow,
  type ActionPlanView,
} from '../../../lib/action-plan';
import type {
  ActionPlanErrorCode,
  ImportActionPlanInput,
  ImportActionPlanResult,
  RunActionPlanResult,
} from '../../../lib/action-plan-action-types';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { resolveEnrichmentProviderForUser } from '../../../lib/ai-provider-resolve';
import { getAiQuotaError } from '../../../lib/ai-quota';
import { isUuid } from '../../../lib/ideas';
import {
  buildTimelineCoachText,
  type SocraticTimelineRevisionRow,
  type SocraticTimelineTextRow,
} from '../../../lib/socratic';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface PlanNodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  active_branch_id: string | null;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

function isLocaleValue(value: unknown): value is Locale {
  return value === 'tr' || value === 'en';
}

function mapError(error: unknown): ActionPlanErrorCode {
  if (error instanceof AiGatewayError) {
    if (error.code === 'AI_INPUT_TOO_LONG') return 'CONTENT_TOO_LONG';
    if (error.code === 'AI_PROVIDER_UNSUPPORTED') return 'AI_PROVIDER_NOT_CONFIGURED';
  }
  if (error instanceof Error && error.message === 'AI_PROCESSING_BLOCKED_BY_PRIVACY') {
    return 'AI_BLOCKED';
  }
  return 'AI_FAILED';
}

async function resolvePlanProvider(userId: string): Promise<EnrichmentProvider | null> {
  try {
    const admin = createSupabaseAdminClient();
    const provider = await resolveEnrichmentProviderForUser(admin, userId);
    if (provider) {
      return provider;
    }
  } catch {
    // Server-only admin key may be absent locally; fall back to env provider.
  }

  try {
    return resolveEnrichmentProvider();
  } catch {
    return null;
  }
}

async function loadPlanTimelineText(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<string> {
  const [timelineResult, revisionResult] = await Promise.all([
    supabase
      .from('timeline_entries')
      .select('id, body_md, transcript_text, ocr_text, extracted_text')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(120),
    supabase
      .from('timeline_entry_revisions')
      .select('timeline_entry_id, corrected_text, created_at')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(200),
  ]);

  const rows =
    !timelineResult.error && Array.isArray(timelineResult.data)
      ? (timelineResult.data as SocraticTimelineTextRow[])
      : [];
  const revisions =
    !revisionResult.error && Array.isArray(revisionResult.data)
      ? (revisionResult.data as SocraticTimelineRevisionRow[])
      : [];

  return buildTimelineCoachText(rows, revisions);
}

async function loadLatestAnalysisContext(
  supabase: SupabaseClient,
  nodeId: string,
  analysisType: 'location_market_research' | 'advisory_board_swot',
): Promise<{ id: string | null; markdown: string }> {
  const { data } = await supabase
    .from('ai_analyses')
    .select('id, result_markdown')
    .eq('node_id', nodeId)
    .eq('analysis_type', analysisType)
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return { id: null, markdown: '' };
  }
  const record = data as { id?: unknown; result_markdown?: unknown };
  return {
    id: typeof record.id === 'string' ? record.id : null,
    markdown: typeof record.result_markdown === 'string' ? record.result_markdown : '',
  };
}

export async function runActionPlanAction(input: {
  ideaId: string;
  locale: 'tr' | 'en';
}): Promise<RunActionPlanResult> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    !isUuid(input.ideaId) ||
    !isLocaleValue(input.locale)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select(
      'id, workspace_id, title, current_content_md, active_branch_id, allow_ai_processing, is_vault',
    )
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as PlanNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const { data: workspaceData } = await supabase
    .from('workspaces')
    .select('default_currency')
    .eq('id', node.workspace_id)
    .maybeSingle();
  const workspaceCurrency =
    workspaceData &&
    typeof (workspaceData as { default_currency?: unknown }).default_currency === 'string'
      ? (workspaceData as { default_currency: string }).default_currency.trim().toUpperCase()
      : '';
  const currencyCode =
    workspaceCurrency.length === 3
      ? workspaceCurrency
      : input.locale === 'tr'
        ? 'TRY'
        : 'USD';

  const [research, advisory] = await Promise.all([
    loadLatestAnalysisContext(supabase, node.id, 'location_market_research'),
    loadLatestAnalysisContext(supabase, node.id, 'advisory_board_swot'),
  ]);

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  const provider = await resolvePlanProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  const timelineText = await loadPlanTimelineText(supabase, node.id);

  let result: Awaited<ReturnType<typeof runActionPlanMvp>>;
  try {
    result = await runActionPlanMvp(
      {
        title: node.title,
        contentMd: node.current_content_md,
        timelineText,
        researchContext: research.markdown,
        advisoryContext: advisory.markdown,
        currencyCode,
        locale: input.locale,
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
      },
      provider,
    );
  } catch (error) {
    return { status: 'error', code: mapError(error) };
  }

  const now = new Date().toISOString();
  const row = buildActionPlanAnalysisRow({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    userId: user.id,
    result,
    researchAnalysisId: research.id,
    advisoryAnalysisId: advisory.id,
    locale: input.locale,
    at: now,
  });

  let analysisId: string;
  try {
    const admin = createSupabaseAdminClient();
    const { data: inserted, error: ledgerError } = await admin
      .from('ai_analyses')
      .insert(row)
      .select('id')
      .single();
    if (ledgerError || !inserted) {
      return { status: 'error', code: 'SAVE_FAILED' };
    }
    analysisId = (inserted as { id: string }).id;
  } catch {
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  const usedStub = result.provider === 'stub';
  const plan: ActionPlanView = {
    id: analysisId,
    plan: result.plan,
    providerModel: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
    researchAnalysisId: research.id,
    advisoryAnalysisId: advisory.id,
    locale: input.locale,
    createdAt: now,
  };

  revalidatePath(`/ideas/${input.ideaId}`);

  return {
    status: 'success',
    plan,
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
  };
}

export async function importActionPlanToProjectTasks(
  input: ImportActionPlanInput,
): Promise<ImportActionPlanResult> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    typeof input.analysisId !== 'string' ||
    !isUuid(input.ideaId) ||
    !isUuid(input.analysisId)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select('id, workspace_id, stage, active_branch_id')
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }
  const node = nodeData as {
    id: string;
    workspace_id: string;
    stage: string;
    active_branch_id: string | null;
  };

  const { data: analysisData } = await supabase
    .from('ai_analyses')
    .select('id, provider_model, estimated_cost_usd, created_at, result_structured')
    .eq('id', input.analysisId)
    .eq('node_id', node.id)
    .eq('requested_by', user.id)
    .eq('analysis_type', 'action_plan_mvp')
    .eq('status', 'completed')
    .maybeSingle();

  const parsedPlan = parseStoredActionPlanRow(analysisData);
  if (!parsedPlan) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const marker = actionPlanMarker(parsedPlan.id);
  const { data: existingTasks } = await supabase
    .from('project_tasks')
    .select('id')
    .eq('node_id', node.id)
    .like('description_md', `%${marker}%`);

  if (Array.isArray(existingTasks) && existingTasks.length > 0) {
    return {
      status: 'success',
      taskCount: existingTasks.length,
      alreadyImported: true,
      stageUpdated: false,
    };
  }

  const baseDate = new Date().toISOString().slice(0, 10);
  const rows = buildProjectTaskRowsFromPlan({
    analysisId: parsedPlan.id,
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    plan: parsedPlan.plan,
    locale: parsedPlan.locale,
    baseDate,
  });

  const { data: insertedTasks, error: insertError } = await supabase
    .from('project_tasks')
    .insert(rows)
    .select('id');

  if (insertError || !Array.isArray(insertedTasks)) {
    return { status: 'error', code: 'IMPORT_FAILED' };
  }

  let stageUpdated = false;
  if (node.stage !== 'project') {
    const { error: stageError } = await supabase
      .from('mind_nodes')
      .update({ stage: 'project' })
      .eq('id', node.id)
      .eq('created_by', user.id);

    if (!stageError) {
      stageUpdated = true;
      await supabase.from('timeline_entries').insert({
        workspace_id: node.workspace_id,
        node_id: node.id,
        branch_id: node.active_branch_id,
        created_by: user.id,
        entry_type: 'stage_change',
        body_md: '',
        structured_payload: { from_stage: node.stage, to_stage: 'project' },
      });
    }
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${input.ideaId}`);

  return {
    status: 'success',
    taskCount: insertedTasks.length,
    alreadyImported: false,
    stageUpdated,
  };
}
