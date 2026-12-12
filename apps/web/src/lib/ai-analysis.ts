import type { EnrichmentResult, Layer1Enrichment } from '@mindloom/ai';

export type AiBillingSource = 'platform_credit' | 'user_byok';

export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 40;

export interface AiAnalysisRow {
  workspace_id: string;
  node_id: string;
  requested_by: string;
  analysis_type: 'tier1_enrichment';
  status: 'completed';
  provider_model: string;
  billing_source: AiBillingSource;
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: Layer1Enrichment;
  completed_at: string;
}

export type TagValidation =
  | { ok: true; tags: string[] }
  | { ok: false; code: 'INVALID_TAGS' };

export function normalizeTags(raw: unknown): TagValidation {
  if (!Array.isArray(raw)) {
    return { ok: false, code: 'INVALID_TAGS' };
  }

  const tags: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') {
      return { ok: false, code: 'INVALID_TAGS' };
    }

    const tag = item.trim();
    if (!tag || tag.length > MAX_TAG_LENGTH) {
      return { ok: false, code: 'INVALID_TAGS' };
    }

    if (!tags.includes(tag)) {
      tags.push(tag);
    }
  }

  if (tags.length > MAX_TAGS) {
    return { ok: false, code: 'INVALID_TAGS' };
  }

  return { ok: true, tags };
}

export function buildAiAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  userId: string;
  result: EnrichmentResult;
}): AiAnalysisRow {
  const { workspaceId, nodeId, userId, result } = params;

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    requested_by: userId,
    analysis_type: 'tier1_enrichment',
    status: 'completed',
    provider_model: result.model,
    billing_source: result.billingSource,
    prompt_tokens: result.usage.promptTokens,
    completion_tokens: result.usage.completionTokens,
    estimated_cost_usd: result.estimatedCostUsd ?? 0,
    result_markdown: result.enrichment.summary,
    result_structured: result.enrichment,
    completed_at: new Date().toISOString(),
  };
}

export const MAX_AI_ERROR_LENGTH = 500;

export interface AiAnalysisFailureRow {
  workspace_id: string;
  node_id: string;
  requested_by: string | null;
  analysis_type: 'tier1_enrichment';
  status: 'failed';
  provider_model: string;
  billing_source: AiBillingSource;
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: null;
  result_structured: Record<string, never>;
  error_message: string;
  completed_at: string;
}

/**
 * Terminal worker failures still produce an append-only ledger row so the user
 * can see that enrichment was attempted and why it stopped.
 */
export function buildAiFailureRow(params: {
  workspaceId: string;
  nodeId: string;
  userId: string | null;
  providerModel?: string;
  errorMessage: string;
}): AiAnalysisFailureRow {
  const { workspaceId, nodeId, userId, providerModel, errorMessage } = params;

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    requested_by: userId,
    analysis_type: 'tier1_enrichment',
    status: 'failed',
    provider_model: providerModel?.trim() || 'pending_worker',
    billing_source: 'platform_credit',
    prompt_tokens: 0,
    completion_tokens: 0,
    estimated_cost_usd: 0,
    result_markdown: null,
    result_structured: {},
    error_message: errorMessage.slice(0, MAX_AI_ERROR_LENGTH),
    completed_at: new Date().toISOString(),
  };
}
