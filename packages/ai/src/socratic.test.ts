import { describe, expect, it } from 'vitest';
import { AiGatewayError, coachSocraticSession } from './gateway';
import type { EnrichmentProvider, StructuredPromptInput } from './provider-types';
import { createStubProvider } from './providers/stub';
import {
  SOCRATIC_DIMENSIONS,
  SocraticCoachSchema,
  detectSocraticCoverage,
} from './socratic-schema';

const validCoach = {
  completenessScore: 25,
  missingDimensions: ['audience', 'capital'],
  focusDimension: 'audience',
  nextQuestion: 'Birincil hedef müşterin kim?',
  suggestions: ['Genç profesyoneller', 'Yerel sakinler', 'Küçük işletmeler'],
  isComplete: false,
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
        usage: { promptTokens: 100, completionTokens: 40 },
      };
    },
  };
}

const baseInput = {
  title: 'Kadıköy kafe',
  contentMd: 'Kadıköyde küçük bir kafe açmak istiyorum.',
  timelineText: '',
  history: [],
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('SocraticCoachSchema', () => {
  it('accepts a valid active session', () => {
    expect(SocraticCoachSchema.safeParse(validCoach).success).toBe(true);
  });

  it('requires exactly three suggestions while active', () => {
    expect(
      SocraticCoachSchema.safeParse({ ...validCoach, suggestions: ['tek'] }).success,
    ).toBe(false);
  });

  it('accepts a complete session with null question and empty suggestions', () => {
    expect(
      SocraticCoachSchema.safeParse({
        completenessScore: 100,
        missingDimensions: [],
        focusDimension: null,
        nextQuestion: null,
        suggestions: [],
        isComplete: true,
      }).success,
    ).toBe(true);
  });

  it('rejects a focus dimension that is not missing', () => {
    expect(
      SocraticCoachSchema.safeParse({ ...validCoach, focusDimension: 'solution' }).success,
    ).toBe(false);
  });
});

describe('coachSocraticSession', () => {
  it('blocks vault and opted-out ideas before calling the provider', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validCoach], seen);

    await expect(
      coachSocraticSession(
        { ...baseInput, privacy: { allowAiProcessing: true, isVault: true } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');

    await expect(
      coachSocraticSession(
        { ...baseInput, privacy: { allowAiProcessing: false, isVault: false } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');

    expect(seen).toHaveLength(0);
  });

  it('rejects empty context', async () => {
    const provider = createStructuredProvider([validCoach]);
    await expect(
      coachSocraticSession({ ...baseInput, title: '', contentMd: '  ', timelineText: '' }, provider),
    ).rejects.toMatchObject({ code: 'AI_INPUT_EMPTY' });
  });

  it('returns validated coach output with usage and cost', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([validCoach], seen);

    const result = await coachSocraticSession(
      { ...baseInput, history: [{ question: 'Nerede?', answer: 'Kadıköy' }] },
      provider,
    );

    expect(result.coach).toEqual(validCoach);
    expect(result.provider).toBe('fake');
    expect(result.usage).toEqual({ promptTokens: 100, completionTokens: 40 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(seen[0]?.user).toContain('Kadıköy');
    expect(seen[0]?.user).toContain('Nerede?');
    expect(seen[0]?.socratic?.history).toHaveLength(1);
  });

  it('repairs once and sums token usage', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider(
      [{ ...validCoach, suggestions: [] }, validCoach],
      seen,
    );

    const result = await coachSocraticSession(baseInput, provider);

    expect(result.coach).toEqual(validCoach);
    expect(result.usage).toEqual({ promptTokens: 200, completionTokens: 80 });
    expect(seen).toHaveLength(2);
    expect(seen[1]?.user).toContain('Previous response failed validation');
  });

  it('fails terminally after an invalid repair attempt', async () => {
    const provider = createStructuredProvider([{ ...validCoach, nextQuestion: null }]);
    await expect(coachSocraticSession(baseInput, provider)).rejects.toBeInstanceOf(
      AiGatewayError,
    );
  });
});

describe('createStubProvider Socratic coach', () => {
  it('asks one question with three suggestions and reports missing dimensions', async () => {
    const provider = createStubProvider();
    const result = await coachSocraticSession(
      {
        ...baseInput,
        contentMd: 'Kadıköyde kafe açmak istiyorum',
      },
      provider,
    );

    expect(result.coach.isComplete).toBe(false);
    expect(result.coach.nextQuestion).toMatch(/\?$/);
    expect(result.coach.suggestions).toHaveLength(3);
    expect(result.coach.missingDimensions.length).toBeGreaterThan(0);
    expect(result.coach.completenessScore).toBeLessThan(100);
    expect(result.billingSource).toBe('platform_credit');
  });

  it('completes when all eight dimensions are covered', async () => {
    const provider = createStubProvider();
    const result = await coachSocraticSession(
      {
        ...baseInput,
        title: 'Kafe',
        contentMd: [
          'Problem: müşteriler kahve için uzun kuyrukta bekliyor.',
          'Hedef kitle: genç profesyoneller.',
          'Konum: Kadıköy semtinde bir dükkân.',
          'Çözüm: mobil sipariş ve hızlı teslim.',
          'Ekip: bir ortakla çalışacağım.',
          'Sermaye: 500.000 TL bütçe.',
          'Gelir: aylık abonelik ve satış.',
          'Neden şimdi: rakip yok ve farklı bir deneyim sunuyoruz.',
        ].join('\n'),
      },
      provider,
    );

    expect(result.coach.isComplete).toBe(true);
    expect(result.coach.completenessScore).toBe(100);
    expect(result.coach.missingDimensions).toEqual([]);
    expect(result.coach.nextQuestion).toBeNull();
  });

  it('localizes questions to English', async () => {
    const provider = createStubProvider();
    const result = await coachSocraticSession(
      { ...baseInput, locale: 'en', contentMd: 'A small coffee shop' },
      provider,
    );
    expect(result.coach.nextQuestion).toBeTruthy();
    expect(result.coach.suggestions).toHaveLength(3);
  });
});

describe('detectSocraticCoverage', () => {
  it('counts covered dimensions deterministically', () => {
    const coverage = detectSocraticCoverage('Kadıköyde kafe açmak istiyorum');
    expect(coverage.covered).toContain('location');
    expect(coverage.missing).toContain('capital');
    expect(coverage.covered.length + coverage.missing.length).toBe(
      SOCRATIC_DIMENSIONS.length,
    );
  });
});
