import { describe, expect, it } from 'vitest';
import { AiGatewayError, synthesizeLivingDocument } from './gateway';
import type { EnrichmentProvider, StructuredPromptInput } from './provider-types';
import { createStubProvider } from './providers/stub';
import {
  DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH,
  DocumentSynthesisSchema,
} from './synthesis-schema';

const validSynthesis = {
  synthesizedContent: '# Kafe\n\nKadıköyde küçük bir kafe.\n\n## Bütçe\n\n900.000 TL.',
  changeSummary: 'Bütçe sınırı ve saha gözlemleri ana dokümana işlendi.',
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
      return {
        raw,
        usage: { promptTokens: 300, completionTokens: 150 },
      };
    },
  };
}

const baseInput = {
  title: 'Kadıköy kafe',
  currentContentMd: '# Kafe\n\nKadıköyde küçük bir kafe.',
  newTimelineText: 'Saha gözlemi: bütçe sınırı 900.000 TL.',
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('DocumentSynthesisSchema', () => {
  it('accepts a valid synthesis result', () => {
    expect(DocumentSynthesisSchema.safeParse(validSynthesis).success).toBe(true);
  });

  it('rejects empty content or summary', () => {
    expect(
      DocumentSynthesisSchema.safeParse({ ...validSynthesis, synthesizedContent: '   ' })
        .success,
    ).toBe(false);
    expect(
      DocumentSynthesisSchema.safeParse({ ...validSynthesis, changeSummary: '' }).success,
    ).toBe(false);
  });

  it('rejects content beyond the document limit', () => {
    expect(
      DocumentSynthesisSchema.safeParse({
        ...validSynthesis,
        synthesizedContent: 'a'.repeat(DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH + 1),
      }).success,
    ).toBe(false);
  });
});

describe('synthesizeLivingDocument', () => {
  it('blocks vault and opted-out ideas before calling the provider', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validSynthesis], seen);

    await expect(
      synthesizeLivingDocument(
        { ...baseInput, privacy: { allowAiProcessing: true, isVault: true } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');

    await expect(
      synthesizeLivingDocument(
        { ...baseInput, privacy: { allowAiProcessing: false, isVault: false } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');

    expect(seen).toHaveLength(0);
  });

  it('rejects empty input', async () => {
    const provider = createStructuredProvider([validSynthesis]);
    await expect(
      synthesizeLivingDocument(
        { ...baseInput, title: '', currentContentMd: ' ', newTimelineText: '' },
        provider,
      ),
    ).rejects.toMatchObject({ code: 'AI_INPUT_EMPTY' });
  });

  it('returns validated synthesis with usage and cost', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validSynthesis], seen);

    const result = await synthesizeLivingDocument(baseInput, provider);

    expect(result.synthesis).toEqual(validSynthesis);
    expect(result.provider).toBe('fake');
    expect(result.usage).toEqual({ promptTokens: 300, completionTokens: 150 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(seen[0]?.kind).toBe('document_synthesis');
    expect(seen[0]?.user).toContain('Kadıköyde küçük bir kafe');
    expect(seen[0]?.user).toContain('900.000 TL');
    expect(seen[0]?.synthesis).toEqual({
      currentContent: baseInput.currentContentMd,
      timelineText: baseInput.newTimelineText,
    });
    expect(seen[0]?.system).toContain('Living Document Merger');
  });

  it('repairs once and sums token usage', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider(
      [{ ...validSynthesis, changeSummary: '' }, validSynthesis],
      seen,
    );

    const result = await synthesizeLivingDocument(baseInput, provider);

    expect(result.synthesis).toEqual(validSynthesis);
    expect(result.usage).toEqual({ promptTokens: 600, completionTokens: 300 });
    expect(seen).toHaveLength(2);
    expect(seen[1]?.user).toContain('Previous response failed validation');
  });

  it('fails terminally after an invalid repair attempt', async () => {
    const provider = createStructuredProvider([
      { ...validSynthesis, synthesizedContent: '' },
    ]);
    await expect(synthesizeLivingDocument(baseInput, provider)).rejects.toBeInstanceOf(
      AiGatewayError,
    );
  });
});

describe('createStubProvider document synthesis', () => {
  it('merges new timeline entries into the current document', async () => {
    const provider = createStubProvider();
    const result = await synthesizeLivingDocument(baseInput, provider);

    expect(result.synthesis.synthesizedContent).toContain('Kadıköyde küçük bir kafe.');
    expect(result.synthesis.synthesizedContent).toContain('## Yeni Eklemeler');
    expect(result.synthesis.synthesizedContent).toContain('900.000 TL');
    expect(result.synthesis.changeSummary).toContain('sentezlendi');
    expect(result.billingSource).toBe('platform_credit');
  });

  it('localizes the summary to English', async () => {
    const provider = createStubProvider();
    const result = await synthesizeLivingDocument(
      { ...baseInput, locale: 'en', currentContentMd: 'Current doc', newTimelineText: 'New note' },
      provider,
    );

    expect(result.synthesis.synthesizedContent).toContain('## New Additions');
    expect(result.synthesis.changeSummary).toContain('synthesized');
  });

  it('keeps the stub output within the document limit', async () => {
    const provider = createStubProvider();
    const result = await synthesizeLivingDocument(
      {
        ...baseInput,
        currentContentMd: 'a'.repeat(49_000),
        newTimelineText: 'b'.repeat(900),
      },
      provider,
    );

    expect(result.synthesis.synthesizedContent.length).toBeLessThanOrEqual(
      DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH,
    );
  });
});
