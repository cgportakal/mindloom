'use server';

import { AiGatewayError, enrichCapture } from '@mindloom/ai';
import type { EnrichmentProvider } from '@mindloom/ai';
import { revalidatePath } from 'next/cache';
import type { AiPreviewState, ApplyEnrichmentState } from '../../../lib/ai-action-types';
import { buildAiAnalysisRow, normalizeTags } from '../../../lib/ai-analysis';
import { enrichmentChangeSummary } from '../../../lib/ai-enrichment-summary';
import { getAiQuotaError } from '../../../lib/ai-quota';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface NodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

export async function previewIdeaEnrichment(
  ideaId: string,
  locale: 'tr' | 'en',
): Promise<AiPreviewState> {
  if (!isUuid(ideaId)) {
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
      'id, workspace_id, title, current_content_md, allow_ai_processing, is_vault',
    )
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as NodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  let provider: EnrichmentProvider;
  try {
    provider = resolveEnrichmentProvider();
  } catch {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  try {
    const result = await enrichCapture(
      {
        text: node.current_content_md,
        locale,
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
        existingTitle: node.title,
      },
      provider,
    );

    let analysisId: string | null = null;
    let persisted = false;

    try {
      const admin = createSupabaseAdminClient();
      const row = buildAiAnalysisRow({
        workspaceId: node.workspace_id,
        nodeId: node.id,
        userId: user.id,
        result,
      });
      const { data: inserted, error } = await admin
        .from('ai_analyses')
        .insert(row)
        .select('id')
        .single();

      if (!error && inserted) {
        analysisId = (inserted as { id: string }).id;
        persisted = true;
      }
    } catch {
      // The preview is still useful when the server-only ledger key is absent.
      persisted = false;
    }

    return {
      status: 'success',
      preview: result.enrichment,
      provider: result.provider,
      model: result.model,
      estimatedCostUsd: result.estimatedCostUsd,
      analysisId,
      persisted,
      usedStub: result.provider === 'stub',
    };
  } catch (error) {
    if (error instanceof AiGatewayError) {
      if (error.code === 'AI_INPUT_EMPTY') {
        return { status: 'error', code: 'EMPTY_CONTENT' };
      }
      if (error.code === 'AI_INPUT_TOO_LONG') {
        return { status: 'error', code: 'CONTENT_TOO_LONG' };
      }
    }
    return { status: 'error', code: 'AI_FAILED' };
  }
}

export async function applyIdeaEnrichment(
  ideaId: string,
  title: string,
  tags: unknown,
  locale: 'tr' | 'en' = 'tr',
): Promise<ApplyEnrichmentState> {
  if (!isUuid(ideaId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const cleanTitle = title.trim();
  if (!cleanTitle || cleanTitle.length > 200) {
    return { status: 'error', code: 'INVALID_TITLE' };
  }

  const normalizedTags = normalizeTags(tags);
  if (!normalizedTags.ok) {
    return { status: 'error', code: 'INVALID_TAGS' };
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
    .select('id, current_content_md, allow_ai_processing, is_vault')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as {
    id: string;
    current_content_md: string;
    allow_ai_processing: boolean;
    is_vault: boolean;
  };

  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const { error: commitError } = await supabase.rpc('commit_node_version', {
    p_node_id: node.id,
    p_title: cleanTitle,
    p_content_md: node.current_content_md,
    p_change_summary: enrichmentChangeSummary(locale),
    p_author_kind: 'ai_synthesis',
  });

  if (commitError) {
    if (commitError.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }

    if (commitError.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }

    return { status: 'error', code: 'UPDATE_FAILED' };
  }

  const { error } = await supabase
    .from('mind_nodes')
    .update({ tags: normalizedTags.tags })
    .eq('id', ideaId)
    .eq('created_by', user.id);

  if (error) {
    return { status: 'error', code: 'UPDATE_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}
