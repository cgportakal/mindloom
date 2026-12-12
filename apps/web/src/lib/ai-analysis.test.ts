import { describe, expect, it } from 'vitest';
import type { EnrichmentResult } from '@mindloom/ai';
import {
  buildAiAnalysisRow,
  buildAiFailureRow,
  MAX_AI_ERROR_LENGTH,
  normalizeTags,
} from './ai-analysis';

const result: EnrichmentResult = {
  enrichment: {
    title: 'Kafe fikri',
    summary: 'Kadıköy’de kafe açma fikri.',
    nodeType: 'business_idea',
    tags: ['kafe'],
    questions: ['Bütçen nedir?'],
  },
  provider: 'stub',
  model: 'stub-deterministic',
  usage: { promptTokens: 120, completionTokens: 40 },
  estimatedCostUsd: null,
  billingSource: 'platform_credit',
};

describe('normalizeTags', () => {
  it('trims, deduplicates and accepts valid tags', () => {
    expect(normalizeTags([' kafe ', 'kafe', 'Kadıköy'])).toEqual({
      ok: true,
      tags: ['kafe', 'Kadıköy'],
    });
  });

  it('accepts an empty list', () => {
    expect(normalizeTags([])).toEqual({ ok: true, tags: [] });
  });

  it('rejects non-arrays and non-string items', () => {
    expect(normalizeTags('kafe')).toEqual({ ok: false, code: 'INVALID_TAGS' });
    expect(normalizeTags([42])).toEqual({ ok: false, code: 'INVALID_TAGS' });
  });

  it('rejects empty and over-long tags', () => {
    expect(normalizeTags(['   '])).toEqual({ ok: false, code: 'INVALID_TAGS' });
    expect(normalizeTags(['a'.repeat(41)])).toEqual({ ok: false, code: 'INVALID_TAGS' });
  });

  it('rejects more than eight tags', () => {
    expect(
      normalizeTags(Array.from({ length: 9 }, (_, index) => `tag-${index}`)),
    ).toEqual({ ok: false, code: 'INVALID_TAGS' });
  });
});

describe('buildAiAnalysisRow', () => {
  it('maps a gateway result to the ai_analyses row', () => {
    const row = buildAiAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      userId: 'user-1',
      result,
    });

    expect(row).toMatchObject({
      workspace_id: 'ws-1',
      node_id: 'node-1',
      requested_by: 'user-1',
      analysis_type: 'tier1_enrichment',
      status: 'completed',
      provider_model: 'stub-deterministic',
      billing_source: 'platform_credit',
      prompt_tokens: 120,
      completion_tokens: 40,
      estimated_cost_usd: 0,
      result_markdown: 'Kadıköy’de kafe açma fikri.',
      result_structured: result.enrichment,
    });
    expect(row.completed_at).toMatch(/T/);
  });

  it('keeps the numeric cost when available', () => {
    const row = buildAiAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      userId: 'user-1',
      result: {
        ...result,
        model: 'google/gemini-2.5-flash',
        estimatedCostUsd: 0.000123,
        billingSource: 'user_byok',
      },
    });

    expect(row.estimated_cost_usd).toBe(0.000123);
    expect(row.billing_source).toBe('user_byok');
  });
});

describe('buildAiFailureRow', () => {
  it('records a terminal failure without fake tokens or cost', () => {
    const row = buildAiFailureRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      userId: null,
      errorMessage: 'AI_MAX_ATTEMPTS',
    });

    expect(row).toMatchObject({
      workspace_id: 'ws-1',
      node_id: 'node-1',
      requested_by: null,
      analysis_type: 'tier1_enrichment',
      status: 'failed',
      provider_model: 'pending_worker',
      billing_source: 'platform_credit',
      prompt_tokens: 0,
      completion_tokens: 0,
      estimated_cost_usd: 0,
      result_markdown: null,
      result_structured: {},
      error_message: 'AI_MAX_ATTEMPTS',
    });
  });

  it('truncates long provider errors and keeps the model name', () => {
    const row = buildAiFailureRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      userId: 'user-1',
      providerModel: 'stub-deterministic',
      errorMessage: 'x'.repeat(MAX_AI_ERROR_LENGTH + 50),
    });

    expect(row.provider_model).toBe('stub-deterministic');
    expect(row.error_message).toHaveLength(MAX_AI_ERROR_LENGTH);
  });
});
