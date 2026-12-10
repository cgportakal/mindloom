import { describe, expect, it } from 'vitest';
import { Layer1EnrichmentSchema } from '../enrichment-schema';
import { createStubProvider } from './stub';

const baseInput = {
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('createStubProvider', () => {
  it('classifies app ideas', async () => {
    const provider = createStubProvider();
    const result = await provider.complete({
      ...baseInput,
      text: 'Kira sözleşmesi analiz eden mobil uygulama fikri',
    });

    const parsed = Layer1EnrichmentSchema.parse(result.raw);
    expect(parsed.nodeType).toBe('app_idea');
    expect(parsed.questions.length).toBeGreaterThanOrEqual(3);
  });

  it('classifies business ideas', async () => {
    const provider = createStubProvider();
    const result = await provider.complete({
      ...baseInput,
      text: 'Kadıköy’de küçük bir kafe açmak istiyorum',
    });

    expect(Layer1EnrichmentSchema.parse(result.raw).nodeType).toBe('business_idea');
  });

  it('classifies media and people notes', async () => {
    const provider = createStubProvider();

    const media = await provider.complete({
      ...baseInput,
      text: 'Dune filmi ve kitabı hakkında not',
    });
    const person = await provider.complete({
      ...baseInput,
      text: 'Selim ile tedarik zinciri konusunu konuştum',
    });

    expect(Layer1EnrichmentSchema.parse(media.raw).nodeType).toBe('media_item');
    expect(Layer1EnrichmentSchema.parse(person.raw).nodeType).toBe('person_note');
  });

  it('falls back to quick thoughts without questions', async () => {
    const provider = createStubProvider();
    const result = await provider.complete({
      ...baseInput,
      text: 'Bugün hava çok güzeldi',
    });

    const parsed = Layer1EnrichmentSchema.parse(result.raw);
    expect(parsed.nodeType).toBe('quick_thought');
    expect(parsed.questions).toEqual([]);
  });

  it('builds deterministic titles and positive usage', async () => {
    const provider = createStubProvider();
    const input = {
      ...baseInput,
      text: 'Yeni bir fikir\nikinci satır',
    };

    const first = await provider.complete(input);
    const second = await provider.complete(input);

    expect(first.raw).toEqual(second.raw);
    expect(first.usage.promptTokens).toBeGreaterThan(0);
    expect(first.usage.completionTokens).toBeGreaterThan(0);
  });

  it('localizes business questions', async () => {
    const provider = createStubProvider();
    const result = await provider.complete({
      locale: 'en',
      privacy: { allowAiProcessing: true, isVault: false },
      text: 'Open a small coffee shop in Kadikoy',
    });

    const parsed = Layer1EnrichmentSchema.parse(result.raw);
    expect(parsed.questions[0]).toContain('starting capital');
  });
});
