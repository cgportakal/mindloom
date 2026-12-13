import { describe, expect, it } from 'vitest';
import { AiGatewayError, enrichCapture } from './gateway';
import type { EnrichmentProvider } from './provider-types';

const validEnrichment = {
  title: 'Kafe fikri',
  summary: 'Kadıköy’de küçük bir kafe açma fikri.',
  nodeType: 'business_idea',
  tags: ['kafe'],
  questions: ['Bütçen nedir?'],
};

function createFakeProvider(
  raw: unknown = validEnrichment,
  overrides: Partial<EnrichmentProvider> = {},
): EnrichmentProvider {
  return {
    id: 'fake',
    model: 'google/gemini-2.5-flash',
    billingSource: 'platform_credit',
    async complete() {
      return {
        raw,
        usage: { promptTokens: 500, completionTokens: 200 },
      };
    },
    ...overrides,
  };
}

describe('enrichCapture', () => {
  it('blocks vault content before calling the provider', async () => {
    const provider = createFakeProvider();
    await expect(
      enrichCapture(
        {
          text: 'gizli not',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: true },
        },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });

  it('blocks opted-out content', async () => {
    const provider = createFakeProvider();
    await expect(
      enrichCapture(
        {
          text: 'not',
          locale: 'tr',
          privacy: { allowAiProcessing: false, isVault: false },
        },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });

  it('rejects empty and over-long input', async () => {
    const provider = createFakeProvider();

    await expect(
      enrichCapture(
        { text: '   ', locale: 'tr', privacy: { allowAiProcessing: true, isVault: false } },
        provider,
      ),
    ).rejects.toMatchObject({ code: 'AI_INPUT_EMPTY' });

    await expect(
      enrichCapture(
        {
          text: 'a'.repeat(50_001),
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        provider,
      ),
    ).rejects.toMatchObject({ code: 'AI_INPUT_TOO_LONG' });
  });

  it('returns a validated enrichment with usage and cost', async () => {
    const result = await enrichCapture(
      {
        text: 'Kadıköy’de kafe açmak istiyorum',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      },
      createFakeProvider(),
    );

    expect(result.enrichment).toEqual(validEnrichment);
    expect(result.provider).toBe('fake');
    expect(result.billingSource).toBe('platform_credit');
    expect(result.usage).toEqual({ promptTokens: 500, completionTokens: 200 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(result.estimatedCostUsd).toBeLessThan(0.002);
  });

  it('rejects provider output that does not match the schema', async () => {
    const provider = createFakeProvider({ title: '', summary: '' });

    await expect(
      enrichCapture(
        {
          text: 'not',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        provider,
      ),
    ).rejects.toBeInstanceOf(AiGatewayError);
  });

  it('propagates provider errors unchanged', async () => {
    const provider = createFakeProvider(undefined, {
      async complete() {
        throw new Error('PROVIDER_DOWN');
      },
    });

    await expect(
      enrichCapture(
        {
          text: 'not',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        provider,
      ),
    ).rejects.toThrow('PROVIDER_DOWN');
  });

  it('retries once with a repair hint when the schema fails', async () => {
    let calls = 0;
    const provider = createFakeProvider(undefined, {
      async complete() {
        calls += 1;
        if (calls === 1) {
          return { raw: { title: '' }, usage: { promptTokens: 100, completionTokens: 10 } };
        }
        return { raw: validEnrichment, usage: { promptTokens: 120, completionTokens: 40 } };
      },
    });

    const result = await enrichCapture(
      {
        text: 'Kadıköy’de kafe açmak istiyorum',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      },
      provider,
    );

    expect(calls).toBe(2);
    expect(result.enrichment).toEqual(validEnrichment);
    expect(result.usage).toEqual({ promptTokens: 220, completionTokens: 50 });
  });
});
