import { describe, expect, it } from 'vitest';
import {
  enrichDecision,
  isTerminalGatewayCode,
  normalizeAiLocale,
  parseAiEnrichmentJob,
  shouldArchiveAfterRead,
  type EnrichmentNodeSnapshot,
} from './ai-enrichment';

const node: EnrichmentNodeSnapshot = {
  isVault: false,
  allowAiProcessing: true,
  contentMd: 'Kadıköy’de kafe açma fikri',
  hasCompletedAnalysis: false,
};

describe('parseAiEnrichmentJob', () => {
  it('accepts a trigger-written payload', () => {
    expect(
      parseAiEnrichmentJob({
        workspace_id: '11111111-1111-4111-8111-111111111111',
        node_id: '22222222-2222-4222-8222-222222222222',
        requested_by: '33333333-3333-4333-8333-333333333333',
      }),
    ).toEqual({
      workspaceId: '11111111-1111-4111-8111-111111111111',
      nodeId: '22222222-2222-4222-8222-222222222222',
      requestedBy: '33333333-3333-4333-8333-333333333333',
    });
  });

  it('keeps requested_by null when the capture had no user', () => {
    expect(
      parseAiEnrichmentJob({
        workspace_id: '11111111-1111-4111-8111-111111111111',
        node_id: '22222222-2222-4222-8222-222222222222',
        requested_by: null,
      }),
    ).toMatchObject({ requestedBy: null });
  });

  it('rejects malformed payloads so the worker archives them', () => {
    expect(parseAiEnrichmentJob(null)).toBeNull();
    expect(parseAiEnrichmentJob('job')).toBeNull();
    expect(parseAiEnrichmentJob({ node_id: 'not-a-uuid' })).toBeNull();
    expect(
      parseAiEnrichmentJob({
        workspace_id: '11111111-1111-4111-8111-111111111111',
        node_id: 'not-a-uuid',
      }),
    ).toBeNull();
  });
});

describe('enrichDecision', () => {
  it('processes a public, AI-allowed, unprocessed capture', () => {
    expect(enrichDecision(node)).toEqual({ process: true });
  });

  it('blocks Vault before the opt-out flag', () => {
    expect(enrichDecision({ ...node, isVault: true, allowAiProcessing: false })).toEqual({
      process: false,
      reason: 'VAULT',
    });
  });

  it('blocks opt-out captures', () => {
    expect(enrichDecision({ ...node, allowAiProcessing: false })).toEqual({
      process: false,
      reason: 'AI_OPT_OUT',
    });
  });

  it('skips empty or whitespace-only content', () => {
    expect(enrichDecision({ ...node, contentMd: '   \n ' })).toEqual({
      process: false,
      reason: 'EMPTY_CONTENT',
    });
  });

  it('is idempotent when an analysis is already completed', () => {
    expect(enrichDecision({ ...node, hasCompletedAnalysis: true })).toEqual({
      process: false,
      reason: 'ALREADY_ENRICHED',
    });
  });
});

describe('worker guard helpers', () => {
  it('classifies terminal gateway codes', () => {
    expect(isTerminalGatewayCode('AI_INPUT_EMPTY')).toBe(true);
    expect(isTerminalGatewayCode('AI_OUTPUT_INVALID')).toBe(true);
    expect(isTerminalGatewayCode('OPENROUTER_HTTP_429')).toBe(false);
    expect(isTerminalGatewayCode('NETWORK_ERROR')).toBe(false);
  });

  it('archives messages only after the attempt limit', () => {
    expect(shouldArchiveAfterRead(1)).toBe(false);
    expect(shouldArchiveAfterRead(2)).toBe(false);
    expect(shouldArchiveAfterRead(3)).toBe(true);
  });

  it('normalizes workspace locales to tr/en', () => {
    expect(normalizeAiLocale('en')).toBe('en');
    expect(normalizeAiLocale('tr')).toBe('tr');
    expect(normalizeAiLocale(null)).toBe('tr');
    expect(normalizeAiLocale('de')).toBe('tr');
  });
});
