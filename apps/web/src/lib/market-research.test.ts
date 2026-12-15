import { describe, expect, it } from 'vitest';
import type { MarketResearchResult } from '@mindloom/ai';
import {
  buildMarketResearchAnalysisRow,
  buildMarketResearchMarkdown,
  parseStoredMarketResearchRow,
  validateMarketResearchInput,
} from './market-research';

const query = {
  location: 'Kadıköy, İstanbul',
  category: 'kahve dükkanı',
  radiusMeters: 1500,
  currencyCode: 'TRY',
};

const result: MarketResearchResult = {
  research: {
    executiveVerdict: { summary: 'Orta yoğunlukta bir pazar.', competitionScore: 6 },
    localCompetitionSummary: {
      density: 'medium',
      competitors: [
        { name: 'Kafe A', rating: 4.2, reviewCount: 86, priceLevel: 'PRICE_LEVEL_MODERATE', note: 'Kuyruk uzun.' },
      ],
      opportunityGaps: ['Şeffaf fiyat', 'Hızlı servis', 'Paket seçenekleri'],
      demandTrends: ['Yerel talep artıyor.'],
    },
    estimatedCapitalBreakdown: {
      minAmount: 150000,
      maxAmount: 500000,
      currency: 'TRY',
      items: [{ category: 'Kurulum', range: '50.000-100.000 TRY', note: 'Tadilat' }],
    },
    regulatoryAndOperationalNotes: ['İşletme ruhsatı gerekli.'],
    citations: [{ title: 'Kaynak', url: 'https://example.com/source' }],
  },
  provider: 'fake',
  model: 'google/gemini-2.5-flash',
  usage: { promptTokens: 500, completionTokens: 250 },
  estimatedCostUsd: 0.000775,
  billingSource: 'platform_credit',
};

describe('validateMarketResearchInput', () => {
  it('trims valid input and applies the default radius', () => {
    expect(
      validateMarketResearchInput({
        location: '  Kadıköy, İstanbul ',
        category: ' kahve dükkanı ',
        radiusMeters: undefined,
      }),
    ).toEqual({
      ok: true,
      value: {
        location: 'Kadıköy, İstanbul',
        category: 'kahve dükkanı',
        radiusMeters: 1500,
      },
    });
  });

  it('rejects missing fields and out-of-range radius', () => {
    expect(
      validateMarketResearchInput({ location: '', category: 'kafe', radiusMeters: 1000 }),
    ).toEqual({ ok: false, code: 'INVALID_INPUT' });
    expect(
      validateMarketResearchInput({ location: 'Kadıköy', category: 'kafe', radiusMeters: 1 }),
    ).toEqual({ ok: false, code: 'INVALID_INPUT' });
    expect(
      validateMarketResearchInput({ location: 'Kadıköy', category: 'kafe', radiusMeters: 999999 }),
    ).toEqual({ ok: false, code: 'INVALID_INPUT' });
  });
});

describe('buildMarketResearchAnalysisRow', () => {
  it('builds a completed location_market_research ledger row', () => {
    const row = buildMarketResearchAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      userId: 'user-1',
      result,
      query,
      toolProvider: { web: 'stub', places: 'stub', mode: 'stub' },
      at: '2026-12-15T10:00:00.000Z',
    });

    expect(row).toMatchObject({
      analysis_type: 'location_market_research',
      status: 'completed',
      provider_model: 'google/gemini-2.5-flash',
      billing_source: 'platform_credit',
      prompt_tokens: 500,
      completion_tokens: 250,
      estimated_cost_usd: 0.000775,
      completed_at: '2026-12-15T10:00:00.000Z',
    });
    expect(row.result_structured.query).toEqual(query);
    expect(row.result_structured.tool_provider).toEqual({ web: 'stub', places: 'stub', mode: 'stub' });
    expect(row.citations).toEqual(result.research.citations);
    expect(row.result_markdown).toContain('# Bölge ve Pazar Araştırması');
    expect(row.result_markdown).toContain('Kadıköy, İstanbul / kahve dükkanı');
  });

  it('builds readable markdown with sources', () => {
    const markdown = buildMarketResearchMarkdown(result.research, query);
    expect(markdown).toContain('Rekabet skoru: 6/10');
    expect(markdown).toContain('- Şeffaf fiyat');
    expect(markdown).toContain('[Kaynak](https://example.com/source)');
  });
});

describe('parseStoredMarketResearchRow', () => {
  it('parses a stored report and detects stub data', () => {
    const parsed = parseStoredMarketResearchRow({
      id: 'analysis-1',
      provider_model: 'stub-deterministic',
      estimated_cost_usd: 0,
      created_at: '2026-12-15T10:00:00.000Z',
      result_structured: {
        ...result.research,
        query,
        tool_provider: { web: 'stub', places: 'stub', mode: 'stub' },
        generated_at: '2026-12-15T10:00:00.000Z',
      },
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.query).toEqual(query);
    expect(parsed?.usedStub).toBe(true);
    expect(parsed?.toolMode).toBe('stub');
    expect(parsed?.report.localCompetitionSummary.opportunityGaps).toHaveLength(3);
  });

  it('rejects malformed or incomplete rows', () => {
    expect(parseStoredMarketResearchRow(null)).toBeNull();
    expect(
      parseStoredMarketResearchRow({
        id: 'analysis-2',
        created_at: '2026-12-15T10:00:00.000Z',
        result_structured: { executiveVerdict: { summary: 'x', competitionScore: 2 } },
      }),
    ).toBeNull();
    expect(
      parseStoredMarketResearchRow({
        id: 'analysis-3',
        created_at: '2026-12-15T10:00:00.000Z',
        result_structured: { ...result.research, query: { location: '', category: 'kafe' } },
      }),
    ).toBeNull();
  });
});
