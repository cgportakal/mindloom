import { describe, expect, it } from 'vitest';
import { AiGatewayError, runMarketResearch } from './gateway';
import type { EnrichmentProvider, StructuredPromptInput } from './provider-types';
import { createStubProvider } from './providers/stub';
import {
  MarketResearchReportSchema,
  type MarketPlaceEvidence,
  type MarketResearchReport,
  type MarketWebEvidence,
} from './market-research-schema';

const validReport: MarketResearchReport = {
  executiveVerdict: {
    summary: 'Kadıköy kafe pazarı orta yoğunlukta ve fiyat şeffaflığı öne çıkıyor.',
    competitionScore: 6,
  },
  localCompetitionSummary: {
    density: 'medium',
    competitors: [
      {
        name: 'Kafe A',
        rating: 4.2,
        reviewCount: 86,
        priceLevel: 'PRICE_LEVEL_MODERATE',
        note: 'Fiyatlar yüksek.',
      },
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
};

const webEvidence: MarketWebEvidence[] = [
  {
    title: 'Kadıköy kafe trendleri',
    url: 'https://example.com/source',
    content: 'Kadıköyde kahve talebi artıyor.',
  },
  {
    title: 'İkinci kaynak',
    url: 'https://example.com/second',
    content: 'Hızlı servis ve paket öne çıkıyor.',
  },
];

const places: MarketPlaceEvidence[] = [
  {
    name: 'Kafe A',
    address: 'Kadıköy',
    rating: 4.2,
    reviewCount: 86,
    priceLevel: 'PRICE_LEVEL_MODERATE',
    primaryType: 'cafe',
    reviews: [{ text: 'Fiyatlar yüksek ve kuyruk uzun.', rating: 3 }],
  },
];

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
      return { raw, usage: { promptTokens: 400, completionTokens: 200 } };
    },
  };
}

const baseInput = {
  title: 'Kadıköy kafe',
  contentMd: 'Kadıköyde küçük bir kafe açmak istiyorum.',
  timelineText: 'Saha gözlemi: kira 45.000 TL.',
  locationQuery: 'Kadıköy, İstanbul',
  businessCategory: 'kahve dükkanı',
  radiusMeters: 1500,
  currencyCode: 'TRY',
  locale: 'tr' as const,
  webEvidence,
  places,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('MarketResearchReportSchema', () => {
  it('accepts a valid report', () => {
    expect(MarketResearchReportSchema.safeParse(validReport).success).toBe(true);
  });

  it('requires exactly three opportunity gaps', () => {
    expect(
      MarketResearchReportSchema.safeParse({
        ...validReport,
        localCompetitionSummary: {
          ...validReport.localCompetitionSummary,
          opportunityGaps: ['tek'],
        },
      }).success,
    ).toBe(false);
  });

  it('rejects invalid citation URLs and reversed capital ranges', () => {
    expect(
      MarketResearchReportSchema.safeParse({
        ...validReport,
        citations: [{ title: 'bozuk', url: 'not-a-url' }],
      }).success,
    ).toBe(false);
    expect(
      MarketResearchReportSchema.safeParse({
        ...validReport,
        estimatedCapitalBreakdown: {
          ...validReport.estimatedCapitalBreakdown,
          minAmount: 600,
          maxAmount: 100,
        },
      }).success,
    ).toBe(false);
  });
});

describe('runMarketResearch', () => {
  it('blocks vault and opted-out ideas before calling provider or tools', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validReport], seen);

    await expect(
      runMarketResearch(
        { ...baseInput, privacy: { allowAiProcessing: true, isVault: true } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    await expect(
      runMarketResearch(
        { ...baseInput, privacy: { allowAiProcessing: false, isVault: false } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    expect(seen).toHaveLength(0);
  });

  it('rejects missing location or category', async () => {
    const provider = createStructuredProvider([validReport]);
    await expect(
      runMarketResearch({ ...baseInput, locationQuery: '  ' }, provider),
    ).rejects.toMatchObject({ code: 'AI_INPUT_EMPTY' });
  });

  it('passes evidence into the prompt and sanitizes citations', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider(
      [
        {
          ...validReport,
          citations: [
            { title: 'Uydurma', url: 'https://invented.example/fake' },
            { title: 'Doğru', url: 'https://example.com/source' },
          ],
        },
      ],
      seen,
    );

    const result = await runMarketResearch(baseInput, provider);

    expect(result.research.citations).toEqual([
      { title: 'Doğru', url: 'https://example.com/source' },
      { title: 'İkinci kaynak', url: 'https://example.com/second' },
    ]);
    expect(result.usage).toEqual({ promptTokens: 400, completionTokens: 200 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(seen[0]?.kind).toBe('market_research');
    expect(seen[0]?.user).toContain('Kadıköy, İstanbul');
    expect(seen[0]?.user).toContain('https://example.com/source');
    expect(seen[0]?.user).toContain('Fiyatlar yüksek ve kuyruk uzun.');
    expect(seen[0]?.marketResearch?.currencyCode).toBe('TRY');
  });

  it('repairs once and sums token usage', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider(
      [{ ...validReport, localCompetitionSummary: { ...validReport.localCompetitionSummary, opportunityGaps: [] } }, validReport],
      seen,
    );

    const result = await runMarketResearch(baseInput, provider);

    expect(result.usage).toEqual({ promptTokens: 800, completionTokens: 400 });
    expect(seen).toHaveLength(2);
    expect(seen[1]?.user).toContain('Previous response failed validation');
  });

  it('fails terminally after invalid repair', async () => {
    const provider = createStructuredProvider([
      { ...validReport, citations: [{ title: 'x', url: 'nope' }] },
    ]);
    await expect(runMarketResearch(baseInput, provider)).rejects.toBeInstanceOf(
      AiGatewayError,
    );
  });
});

describe('createStubProvider market research', () => {
  it('builds a valid localized report from evidence', async () => {
    const provider = createStubProvider();
    const result = await runMarketResearch(baseInput, provider);

    expect(() => MarketResearchReportSchema.parse(result.research)).not.toThrow();
    expect(result.research.localCompetitionSummary.competitors[0]?.name).toBe('Kafe A');
    expect(result.research.localCompetitionSummary.opportunityGaps).toHaveLength(3);
    expect(result.research.citations).toEqual([
      { title: 'Kadıköy kafe trendleri', url: 'https://example.com/source' },
      { title: 'İkinci kaynak', url: 'https://example.com/second' },
    ]);
    expect(result.research.estimatedCapitalBreakdown.currency).toBe('TRY');
  });

  it('falls back to demo sources when no web evidence exists and localizes English', async () => {
    const provider = createStubProvider();
    const result = await runMarketResearch(
      {
        ...baseInput,
        locale: 'en',
        currencyCode: 'USD',
        webEvidence: [],
        places: [],
      },
      provider,
    );

    expect(result.research.localCompetitionSummary.density).toBe('low');
    expect(result.research.estimatedCapitalBreakdown.currency).toBe('USD');
    expect(result.research.citations[0]?.url).toContain('https://example.com/mindloom-stub/');
    expect(result.research.executiveVerdict.summary).toContain('competition density');
  });
});
