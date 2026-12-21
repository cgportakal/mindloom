'use server';

import {
  AiGatewayError,
  runAdvisoryBoard,
  type EnrichmentProvider,
} from '@mindloom/ai';
import type { Locale } from '@mindloom/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { resolveEnrichmentProviderForUser } from '../../../lib/ai-provider-resolve';
import { getAiQuotaError } from '../../../lib/ai-quota';
import {
  buildAdvisoryBoardAnalysisRow,
  parseStoredAdvisoryBoardRow,
  type AdvisoryBoardView,
} from '../../../lib/advisory-board';
import type {
  AdvisoryBoardActionResult,
  AdvisoryBoardErrorCode,
  CreatePivotBranchInput,
  CreatePivotBranchResult,
} from '../../../lib/advisory-board-action-types';
import { isUuid } from '../../../lib/ideas';
import {
  buildTimelineCoachText,
  type SocraticTimelineRevisionRow,
  type SocraticTimelineTextRow,
} from '../../../lib/socratic';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface AdvisoryNodeRow {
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

function mapError(error: unknown): AdvisoryBoardErrorCode {
  if (error instanceof AiGatewayError) {
    if (error.code === 'AI_INPUT_TOO_LONG') return 'CONTENT_TOO_LONG';
    if (error.code === 'AI_PROVIDER_UNSUPPORTED') return 'AI_PROVIDER_NOT_CONFIGURED';
  }
  if (error instanceof Error && error.message === 'AI_PROCESSING_BLOCKED_BY_PRIVACY') {
    return 'AI_BLOCKED';
  }
  return 'AI_FAILED';
}

async function resolveBoardProvider(userId: string): Promise<EnrichmentProvider | null> {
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

async function loadBoardTimelineText(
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

export async function runAdvisoryBoardAction(input: {
  ideaId: string;
  locale: 'tr' | 'en';
}): Promise<AdvisoryBoardActionResult> {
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

  const node = nodeData as AdvisoryNodeRow;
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

  const { data: researchData } = await supabase
    .from('ai_analyses')
    .select('id, result_markdown')
    .eq('node_id', node.id)
    .eq('analysis_type', 'location_market_research')
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const researchAnalysisId =
    researchData && typeof (researchData as { id?: unknown }).id === 'string'
      ? (researchData as { id: string }).id
      : null;
  const researchContext =
    researchData &&
    typeof (researchData as { result_markdown?: unknown }).result_markdown === 'string'
      ? (researchData as { result_markdown: string }).result_markdown
      : '';

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  const provider = await resolveBoardProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  const timelineText = await loadBoardTimelineText(supabase, node.id);

  let result: Awaited<ReturnType<typeof runAdvisoryBoard>>;
  try {
    result = await runAdvisoryBoard(
      {
        title: node.title,
        contentMd: node.current_content_md,
        timelineText,
        researchContext,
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
  const row = buildAdvisoryBoardAnalysisRow({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    userId: user.id,
    result,
    researchAnalysisId,
    currencyCode,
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
  const report: AdvisoryBoardView = {
    id: analysisId,
    report: result.report,
    providerModel: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
    researchAnalysisId,
    currencyCode,
    createdAt: now,
  };

  revalidatePath(`/ideas/${input.ideaId}`);

  return {
    status: 'success',
    report,
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
  };
}

export async function createAdvisoryPivotBranchAction(
  input: CreatePivotBranchInput,
): Promise<CreatePivotBranchResult> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    !isUuid(input.ideaId) ||
    !Number.isInteger(input.pivotIndex) ||
    input.pivotIndex < 0 ||
    input.pivotIndex > 2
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
    .select('id, active_branch_id')
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }
  const node = nodeData as { id: string; active_branch_id: string | null };

  const { data: boardData } = await supabase
    .from('ai_analyses')
    .select('id, provider_model, estimated_cost_usd, created_at, result_structured')
    .eq('node_id', node.id)
    .eq('analysis_type', 'advisory_board_swot')
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const parsed = parseStoredAdvisoryBoardRow(boardData);
  if (!parsed) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const pivot = parsed.report.riskPivots[input.pivotIndex];
  if (!pivot) {
    return { status: 'error', code: 'PIVOT_INVALID' };
  }

  if (!node.active_branch_id) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const { data: branchData } = await supabase
    .from('node_branches')
    .select('head_version_id')
    .eq('id', node.active_branch_id)
    .maybeSingle();
  const headVersionId =
    branchData &&
    typeof (branchData as { head_version_id?: unknown }).head_version_id === 'string'
      ? (branchData as { head_version_id: string }).head_version_id
      : null;
  if (!headVersionId) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const branchName = `pivot-${crypto.randomUUID().slice(0, 8)}`;
  const displayTitle = pivot.pivot.trim().slice(0, 200);
  const hypothesis = `${pivot.risk} → ${pivot.mitigation} → ${pivot.pivot}`.slice(0, 1_000);

  const { error } = await supabase.rpc('fork_node_branch', {
    p_node_id: node.id,
    p_from_version_id: headVersionId,
    p_name: branchName,
    p_display_title: displayTitle,
    p_hypothesis_note: hypothesis,
  });

  if (error) {
    if (error.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }
    if (error.message === 'VERSION_NOT_FOUND' || error.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }
    return { status: 'error', code: 'CREATE_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${input.ideaId}`);

  return { status: 'success', branchName };
}
