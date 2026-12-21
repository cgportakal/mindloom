'use server';

import {
  AiGatewayError,
  synthesizeLivingDocument,
  type EnrichmentProvider,
} from '@mindloom/ai';
import { getMessages, type Locale } from '@mindloom/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { resolveEnrichmentProviderForUser } from '../../../lib/ai-provider-resolve';
import { getAiQuotaError } from '../../../lib/ai-quota';
import { isUuid } from '../../../lib/ideas';
import {
  buildSynthesisAnalysisRow,
  buildSynthesisSourceEntries,
  formatSynthesisTimelineText,
  parseSynthesisAnalysisRow,
  type SynthesisTimelineRevisionRow,
  type SynthesisTimelineRow,
} from '../../../lib/synthesis';
import type {
  ApplySynthesisInput,
  ApplySynthesisState,
  SynthesisErrorCode,
  SynthesisPreviewState,
} from '../../../lib/synthesis-action-types';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface SynthesisNodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  active_branch_id: string | null;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

interface HeadVersionRow {
  id: string;
  version_number: number;
  title_snapshot: string;
  content_md_snapshot: string;
  created_at: string;
}

interface AnalysisRow {
  id: string;
  analysis_type: string;
  status: string;
  requested_by: string;
  result_structured: unknown;
}

function isLocaleValue(value: unknown): value is Locale {
  return value === 'tr' || value === 'en';
}

function mapError(error: unknown): SynthesisErrorCode {
  if (error instanceof AiGatewayError) {
    if (error.code === 'AI_INPUT_EMPTY') {
      return 'EMPTY_CONTENT';
    }
    if (error.code === 'AI_INPUT_TOO_LONG') {
      return 'CONTENT_TOO_LONG';
    }
    if (error.code === 'AI_PROVIDER_UNSUPPORTED') {
      return 'AI_PROVIDER_NOT_CONFIGURED';
    }
  }

  if (error instanceof Error && error.message === 'AI_PROCESSING_BLOCKED_BY_PRIVACY') {
    return 'AI_BLOCKED';
  }

  return 'AI_FAILED';
}

async function resolveSynthesisProvider(userId: string): Promise<EnrichmentProvider | null> {
  try {
    const admin = createSupabaseAdminClient();
    const provider = await resolveEnrichmentProviderForUser(admin, userId);
    if (provider) {
      return provider;
    }
  } catch {
    // Server-only admin key may be absent in local preview; fall back to env provider.
  }

  try {
    return resolveEnrichmentProvider();
  } catch {
    return null;
  }
}

async function loadHeadVersion(
  supabase: SupabaseClient,
  nodeId: string,
  activeBranchId: string | null,
): Promise<HeadVersionRow | null> {
  if (!activeBranchId) {
    return null;
  }

  const { data: branchData } = await supabase
    .from('node_branches')
    .select('head_version_id')
    .eq('id', activeBranchId)
    .maybeSingle();

  const headVersionId =
    branchData && typeof (branchData as { head_version_id?: unknown }).head_version_id === 'string'
      ? (branchData as { head_version_id: string }).head_version_id
      : null;

  if (!headVersionId) {
    return null;
  }

  const { data: headData } = await supabase
    .from('node_versions')
    .select('id, version_number, title_snapshot, content_md_snapshot, created_at')
    .eq('id', headVersionId)
    .eq('node_id', nodeId)
    .maybeSingle();

  return headData ? (headData as HeadVersionRow) : null;
}

export async function previewDocumentSynthesis(
  ideaId: string,
  locale: 'tr' | 'en',
): Promise<SynthesisPreviewState> {
  if (!isUuid(ideaId) || !isLocaleValue(locale)) {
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
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as SynthesisNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const head = await loadHeadVersion(supabase, node.id, node.active_branch_id);
  if (!head) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const [timelineResult, revisionResult] = await Promise.all([
    supabase
      .from('timeline_entries')
      .select(
        'id, entry_type, body_md, transcript_text, ocr_text, extracted_text, structured_payload, created_at',
      )
      .eq('node_id', node.id)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('timeline_entry_revisions')
      .select('timeline_entry_id, corrected_text, created_at')
      .eq('node_id', node.id)
      .order('created_at', { ascending: false })
      .limit(300),
  ]);

  const rows =
    !timelineResult.error && Array.isArray(timelineResult.data)
      ? (timelineResult.data as SynthesisTimelineRow[])
      : [];
  const revisions =
    !revisionResult.error && Array.isArray(revisionResult.data)
      ? (revisionResult.data as SynthesisTimelineRevisionRow[])
      : [];

  const dict = getMessages(locale);
  const entries = buildSynthesisSourceEntries(rows, revisions, head.created_at, dict);
  if (entries.length === 0) {
    return { status: 'error', code: 'NO_NEW_ENTRIES' };
  }

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  const provider = await resolveSynthesisProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  let result: Awaited<ReturnType<typeof synthesizeLivingDocument>>;
  try {
    result = await synthesizeLivingDocument(
      {
        title: head.title_snapshot || node.title,
        currentContentMd: head.content_md_snapshot,
        newTimelineText: formatSynthesisTimelineText(entries),
        locale,
        currencyCode: locale === 'tr' ? 'TRY' : 'USD',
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

  let analysisId: string;
  try {
    const admin = createSupabaseAdminClient();
    const row = buildSynthesisAnalysisRow({
      workspaceId: node.workspace_id,
      nodeId: node.id,
      branchId: node.active_branch_id,
      userId: user.id,
      result,
      sourceVersionId: head.id,
      sourceVersionNumber: head.version_number,
      sourceEntryCount: entries.length,
    });
    const { data: inserted, error: ledgerError } = await admin
      .from('ai_analyses')
      .insert(row)
      .select('id')
      .single();

    if (ledgerError || !inserted) {
      return { status: 'error', code: 'LEDGER_FAILED' };
    }
    analysisId = (inserted as { id: string }).id;
  } catch {
    return { status: 'error', code: 'LEDGER_FAILED' };
  }

  if (result.synthesis.synthesizedContent.trim() === head.content_md_snapshot.trim()) {
    return { status: 'error', code: 'NO_CHANGES' };
  }

  return {
    status: 'success',
    preview: {
      analysisId,
      synthesizedContent: result.synthesis.synthesizedContent,
      changeSummary: result.synthesis.changeSummary,
      currentContent: head.content_md_snapshot,
      currentVersionId: head.id,
      currentVersionNumber: head.version_number,
      sourceEntryCount: entries.length,
    },
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub: result.provider === 'stub',
  };
}

export async function applyDocumentSynthesis(
  input: ApplySynthesisInput,
): Promise<ApplySynthesisState> {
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
    .select(
      'id, workspace_id, title, current_content_md, active_branch_id, allow_ai_processing, is_vault',
    )
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as SynthesisNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const { data: analysisData, error: analysisError } = await supabase
    .from('ai_analyses')
    .select('id, analysis_type, status, requested_by, result_structured')
    .eq('id', input.analysisId)
    .eq('node_id', node.id)
    .eq('requested_by', user.id)
    .maybeSingle();

  if (analysisError || !analysisData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const analysisRow = analysisData as AnalysisRow;
  if (analysisRow.analysis_type !== 'document_synthesis' || analysisRow.status !== 'completed') {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const stored = parseSynthesisAnalysisRow(analysisRow);
  if (!stored) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const head = await loadHeadVersion(supabase, node.id, node.active_branch_id);
  if (!head) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  if (stored.sourceVersionId !== head.id) {
    return { status: 'error', code: 'VERSION_CONFLICT' };
  }

  if (stored.synthesis.synthesizedContent.trim() === head.content_md_snapshot.trim()) {
    return { status: 'error', code: 'NO_CHANGES' };
  }

  const { data: versionId, error: commitError } = await supabase.rpc('commit_node_version', {
    p_node_id: node.id,
    p_title: node.title,
    p_content_md: stored.synthesis.synthesizedContent,
    p_change_summary: stored.synthesis.changeSummary,
    p_author_kind: 'ai_synthesis',
  });

  if (commitError) {
    if (commitError.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }
    if (commitError.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  if (typeof versionId !== 'string' || !versionId) {
    return { status: 'error', code: 'SAVE_FAILED' };
  }
  if (versionId === head.id) {
    return { status: 'error', code: 'NO_CHANGES' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${input.ideaId}`);

  return { status: 'success', versionId };
}
