import { describe, expect, it } from 'vitest';
import type { AdvisoryBoardResult } from '@mindloom/ai';
import {
  buildAdvisoryBoardAnalysisRow,
  buildAdvisoryBoardMarkdown,
  parseStoredAdvisoryBoardRow,
} from './advisory-board';

const report = {
  executiveSummary: 'Kurul fikri umut verici buldu.',
  personaReviews: [
    {
      persona: 'finance' as const,
      headline: 'Başabaş netleşmeli',
      assessment: 'Sabit giderler hesaplanmalı.',
      keyQuestions: ['Aylık gider nedir?'],
      recommendations: ['3 aylık tampon ayır.'],
    },
    {
      persona: 'marketing' as const,
      headline: 'Tek kanal',
      assessment: 'İlk 100 müşteri için kanal seçilmeli.',
      keyQuestions: ['İlk müşteri nereden?'],
      recommendations: ['Kampanya testi yap.'],
    },
    {
      persona: 'devil_advocate' as const,
      headline: 'Talep riski',
      assessment: 'Talep yoksa kapanır.',
      keyQuestions: ['Pivot sinyali ne?'],
      recommendations: ['Öldürme kriteri yaz.'],
    },
    {
      persona: 'customer' as const,
      headline: 'Alışkanlık',
      assessment: 'İlk deneyim basit olmalı.',
      keyQuestions: ['Neden sana gelsin?'],
      recommendations: ['İlk adımı sadeleştir.'],
    },
  ],
  swot: {
    strengths: ['Odaklı fikir'],
    weaknesses: ['Finansal varsayım'],
    opportunities: ['Yerel talep'],
    threats: ['Kira artışı'],
  },
  leanCanvas: {
    problem: 'Yavaş çözüm',
    customerSegments: 'Genç profesyoneller',
    uniqueValueProposition: 'Hızlı deneyim',
    solution: 'Sade akış',
    channels: 'Yerel ağız',
    revenueStreams: 'Satış geliri',
    costStructure: 'Kira',
    keyMetrics: 'İlk 100 müşteri',
    unfairAdvantage: 'Henüz yok',
  },
  riskPivots: [
    { risk: 'Talep az', mitigation: 'Ön test', pivot: 'Online pilot' },
    { risk: 'CAC yüksek', mitigation: 'Küçük test', pivot: 'B2B hizmet' },
    { risk: 'Maliyet artışı', mitigation: 'Sözleşme', pivot: 'Kapsamı daralt' },
  ],
};

const result: AdvisoryBoardResult = {
  report,
  provider: 'fake',
  model: 'google/gemini-2.5-flash',
  usage: { promptTokens: 900, completionTokens: 700 },
  estimatedCostUsd: 0.00202,
  billingSource: 'platform_credit',
};

describe('buildAdvisoryBoardAnalysisRow', () => {
  it('builds an advisory_board_swot ledger row with markdown and metadata', () => {
    const row = buildAdvisoryBoardAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      userId: 'user-1',
      result,
      researchAnalysisId: 'research-1',
      currencyCode: 'TRY',
      at: '2026-12-15T12:00:00.000Z',
    });

    expect(row).toMatchObject({
      analysis_type: 'advisory_board_swot',
      status: 'completed',
      provider_model: 'google/gemini-2.5-flash',
      billing_source: 'platform_credit',
      prompt_tokens: 900,
      completion_tokens: 700,
      estimated_cost_usd: 0.00202,
      completed_at: '2026-12-15T12:00:00.000Z',
    });
    expect(row.result_structured.research_analysis_id).toBe('research-1');
    expect(row.result_structured.currency_code).toBe('TRY');
    expect(row.result_markdown).toContain('Sanal Danışma Kurulu Raporu');
    expect(row.result_markdown).toContain('### finance');
    expect(row.result_markdown).toContain('## Yalın Kanvas');
  });

  it('builds readable markdown sections', () => {
    const markdown = buildAdvisoryBoardMarkdown(report);
    expect(markdown).toContain('## SWOT');
    expect(markdown).toContain('- Risk: Talep az');
    expect(markdown).toContain('  - Pivot: Online pilot');
  });
});

describe('parseStoredAdvisoryBoardRow', () => {
  it('parses a stored row and detects stub provider', () => {
    const parsed = parseStoredAdvisoryBoardRow({
      id: 'analysis-1',
      provider_model: 'stub-deterministic',
      estimated_cost_usd: 0,
      created_at: '2026-12-15T12:00:00.000Z',
      result_structured: {
        ...report,
        research_analysis_id: null,
        currency_code: 'TRY',
        generated_at: '2026-12-15T12:00:00.000Z',
      },
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.usedStub).toBe(true);
    expect(parsed?.report.riskPivots).toHaveLength(3);
    expect(parsed?.currencyCode).toBe('TRY');
  });

  it('rejects malformed rows', () => {
    expect(parseStoredAdvisoryBoardRow(null)).toBeNull();
    expect(
      parseStoredAdvisoryBoardRow({
        id: 'analysis-2',
        created_at: '2026-12-15T12:00:00.000Z',
        result_structured: { executiveSummary: 'x' },
      }),
    ).toBeNull();
  });
});
