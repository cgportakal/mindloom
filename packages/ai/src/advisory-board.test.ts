import { describe, expect, it } from 'vitest';
import { AiGatewayError, runAdvisoryBoard } from './gateway';
import type { EnrichmentProvider, StructuredPromptInput } from './provider-types';
import { createStubProvider } from './providers/stub';
import {
  AdvisoryBoardReportSchema,
  type AdvisoryBoardReport,
} from './advisory-board-schema';

const validReport: AdvisoryBoardReport = {
  executiveSummary: 'Kurul fikri umut verici ama finansal varsayımların netleşmesini istiyor.',
  personaReviews: [
    {
      persona: 'finance',
      headline: 'Başabaş netleşmeli',
      assessment: 'Sabit giderler ve nakit tamponu hesaplanmalı.',
      keyQuestions: ['Aylık sabit gider nedir?'],
      recommendations: ['3 aylık nakit tamponu ayır.'],
    },
    {
      persona: 'marketing',
      headline: 'Tek kanala odaklan',
      assessment: 'İlk 100 müşteri için tek kanal seçilmeli.',
      keyQuestions: ['İlk müşteriler nereden gelecek?'],
      recommendations: ['Küçük kampanya testi yap.'],
    },
    {
      persona: 'devil_advocate',
      headline: 'Talep riski yüksek',
      assessment: 'Talep yoksa model hızla sıkışır.',
      keyQuestions: ['Pivot sinyali ne olacak?'],
      recommendations: ['Öldürme kriteri yaz.'],
    },
    {
      persona: 'customer',
      headline: 'Alışkanlık değişimi zor',
      assessment: 'İlk deneyim sürtünmesiz olmalı.',
      keyQuestions: ['Müşteri neden sana gelsin?'],
      recommendations: ['İlk adımı sadeleştir.'],
    },
  ],
  swot: {
    strengths: ['Odaklı fikir'],
    weaknesses: ['Finansal varsayım eksik'],
    opportunities: ['Yerel talep'],
    threats: ['Kira artışı'],
  },
  leanCanvas: {
    problem: 'Mevcut çözüm yavaş.',
    customerSegments: 'Genç profesyoneller',
    uniqueValueProposition: 'Hızlı ve şeffaf deneyim',
    solution: 'Sade akış',
    channels: 'Yerel ağız + dijital',
    revenueStreams: 'Satış başına gelir',
    costStructure: 'Kira ve tedarik',
    keyMetrics: 'İlk 100 müşteri',
    unfairAdvantage: 'Henüz yok',
  },
  riskPivots: [
    { risk: 'Talep az', mitigation: 'Ön test', pivot: 'Online pilot' },
    { risk: 'CAC yüksek', mitigation: 'Küçük bütçe testi', pivot: 'B2B hizmet' },
    { risk: 'Maliyet artışı', mitigation: 'Sözleşme', pivot: 'Kapsamı daralt' },
  ],
};

function createStructuredProvider(
  responses: unknown[],
  seen: StructuredPromptInput[] = [],
): EnrichmentProvider {
  let index = 0;
  return {
    id: 'fake',
    model: 'google/gemini-2.5-flash',
    billingSource: 'platform_credit',
    async complete() {
      throw new Error('NOT_USED');
    },
    async completeStructured(input) {
      seen.push(input);
      const raw = responses[Math.min(index, responses.length - 1)];
      index += 1;
      return { raw, usage: { promptTokens: 500, completionTokens: 400 } };
    },
  };
}

const baseInput = {
  title: 'Kadıköy kafe',
  contentMd: 'Kadıköyde küçük bir kafe açmak istiyorum.',
  timelineText: 'Saha gözlemi: kira 45.000 TL.',
  researchContext: 'Pazar araştırması: orta yoğunluk, fiyat şeffaflığı fırsatı.',
  currencyCode: 'TRY',
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('AdvisoryBoardReportSchema', () => {
  it('accepts a valid report', () => {
    expect(AdvisoryBoardReportSchema.safeParse(validReport).success).toBe(true);
  });

  it('requires all four personas exactly once', () => {
    const duplicated = {
      ...validReport,
      personaReviews: [
        validReport.personaReviews[0],
        validReport.personaReviews[0],
        validReport.personaReviews[2],
        validReport.personaReviews[3],
      ],
    };
    expect(AdvisoryBoardReportSchema.safeParse(duplicated).success).toBe(false);
  });

  it('requires exactly three risk pivots and non-empty SWOT lists', () => {
    expect(
      AdvisoryBoardReportSchema.safeParse({
        ...validReport,
        riskPivots: validReport.riskPivots.slice(0, 2),
      }).success,
    ).toBe(false);
    expect(
      AdvisoryBoardReportSchema.safeParse({
        ...validReport,
        swot: { ...validReport.swot, strengths: [] },
      }).success,
    ).toBe(false);
  });
});

describe('runAdvisoryBoard', () => {
  it('blocks vault and opted-out ideas before calling provider', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validReport], seen);

    await expect(
      runAdvisoryBoard(
        { ...baseInput, privacy: { allowAiProcessing: true, isVault: true } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    await expect(
      runAdvisoryBoard(
        { ...baseInput, privacy: { allowAiProcessing: false, isVault: false } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    expect(seen).toHaveLength(0);
  });

  it('passes idea, timeline and research context to the prompt', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validReport], seen);

    const result = await runAdvisoryBoard(baseInput, provider);

    expect(result.report).toEqual(validReport);
    expect(result.usage).toEqual({ promptTokens: 500, completionTokens: 400 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(seen[0]?.kind).toBe('advisory_board');
    expect(seen[0]?.user).toContain('Kadıköyde küçük bir kafe');
    expect(seen[0]?.user).toContain('kira 45.000 TL');
    expect(seen[0]?.user).toContain('fiyat şeffaflığı fırsatı');
    expect(seen[0]?.system).toContain('Virtual Advisory Board');
    expect(seen[0]?.advisoryBoard?.currencyCode).toBe('TRY');
  });

  it('repairs once and sums token usage', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider(
      [{ ...validReport, riskPivots: [] }, validReport],
      seen,
    );

    const result = await runAdvisoryBoard(baseInput, provider);

    expect(result.usage).toEqual({ promptTokens: 1000, completionTokens: 800 });
    expect(seen).toHaveLength(2);
    expect(seen[1]?.user).toContain('Previous response failed validation');
  });

  it('fails terminally after an invalid repair attempt', async () => {
    const provider = createStructuredProvider([
      { ...validReport, personaReviews: validReport.personaReviews.slice(0, 2) },
    ]);
    await expect(runAdvisoryBoard(baseInput, provider)).rejects.toBeInstanceOf(
      AiGatewayError,
    );
  });
});

describe('createStubProvider advisory board', () => {
  it('returns a valid localized board report with 4 personas and 3 pivots', async () => {
    const provider = createStubProvider();
    const result = await runAdvisoryBoard(baseInput, provider);

    expect(() => AdvisoryBoardReportSchema.parse(result.report)).not.toThrow();
    expect(result.report.personaReviews).toHaveLength(4);
    expect(result.report.riskPivots).toHaveLength(3);
    expect(result.report.riskPivots.length).toBe(3);
    expect(result.report.executiveSummary).toContain('danışma kurulu');
    expect(result.report.leanCanvas.revenueStreams).toContain('TRY');
  });

  it('localizes English and preserves research context note', async () => {
    const provider = createStubProvider();
    const result = await runAdvisoryBoard(
      {
        ...baseInput,
        locale: 'en',
        currencyCode: 'USD',
      },
      provider,
    );

    expect(result.report.executiveSummary).toContain('advisory board');
    expect(result.report.executiveSummary).toContain('Market research context');
    expect(result.report.leanCanvas.revenueStreams).toContain('USD');
    expect(result.report.personaReviews.map((item) => item.persona)).toEqual([
      'finance',
      'marketing',
      'devil_advocate',
      'customer',
    ]);
  });
});
