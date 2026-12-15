import { describe, expect, it } from 'vitest';
import { AiGatewayError, runActionPlanMvp } from './gateway';
import type { EnrichmentProvider, StructuredPromptInput } from './provider-types';
import { createStubProvider } from './providers/stub';
import { ActionPlanSchema, type ActionPlan } from './action-plan-schema';

function makePlan(): ActionPlan {
  return {
    summary: 'Yedi günlük doğrulama planı.',
    currency: 'TRY',
    mvpScope: {
      valueProposition: 'Tek adımda hızlı deneyim.',
      targetCustomer: 'Genç profesyoneller',
      coreFeatures: ['Temel akış'],
      outOfScope: ['Otomasyon'],
    },
    validationTasks: Array.from({ length: 7 }, (_, index) => ({
      day: index + 1,
      title: `Gün ${index + 1} görevi`,
      description: 'Müşteriyle görüş ve kanıt topla.',
      priority: 1,
      estimatedCostAmount: index === 0 ? 0 : null,
    })),
    milestones: [
      { title: 'Problem doğrulandı', successCriteria: '6/10 görüşme', targetDay: 7 },
      { title: 'İlk ödeme', successCriteria: '2 ön ödeme', targetDay: 30 },
      { title: 'Tekrar eden kanal', successCriteria: 'Ölçülebilir dönüşüm', targetDay: 60 },
    ],
    budgetItems: [{ category: 'Pilot', amount: 10000, note: 'Kurulum' }],
  };
}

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
      return { raw, usage: { promptTokens: 600, completionTokens: 500 } };
    },
  };
}

const baseInput = {
  title: 'Kadıköy kafe',
  contentMd: 'Kadıköyde küçük bir kafe açmak istiyorum.',
  timelineText: 'Saha gözlemi: kira 45.000 TL.',
  researchContext: 'Pazar araştırması: orta yoğunluk.',
  advisoryContext: 'Danışma kurulu: finans varsayımları netleşmeli.',
  currencyCode: 'TRY',
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
};

describe('ActionPlanSchema', () => {
  it('accepts a valid seven-day plan', () => {
    expect(ActionPlanSchema.safeParse(makePlan()).success).toBe(true);
  });

  it('requires one task for each day 1 to 7', () => {
    const plan = makePlan();
    plan.validationTasks[6] = { ...plan.validationTasks[6], day: 1 };
    expect(ActionPlanSchema.safeParse(plan).success).toBe(false);
  });

  it('rejects missing milestones and budget items', () => {
    expect(
      ActionPlanSchema.safeParse({
        ...makePlan(),
        milestones: makePlan().milestones.slice(0, 2),
      }).success,
    ).toBe(false);
    expect(
      ActionPlanSchema.safeParse({ ...makePlan(), budgetItems: [] }).success,
    ).toBe(false);
  });
});

describe('runActionPlanMvp', () => {
  it('blocks vault and opted-out ideas before calling provider', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([makePlan()], seen);
    await expect(
      runActionPlanMvp(
        { ...baseInput, privacy: { allowAiProcessing: true, isVault: true } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    await expect(
      runActionPlanMvp(
        { ...baseInput, privacy: { allowAiProcessing: false, isVault: false } },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
    expect(seen).toHaveLength(0);
  });

  it('passes all contexts to the prompt and returns cost metadata', async () => {
    const seen: StructuredPromptInput[] = [];
    const provider = createStructuredProvider([makePlan()], seen);

    const result = await runActionPlanMvp(baseInput, provider);

    expect(result.plan).toEqual(makePlan());
    expect(result.usage).toEqual({ promptTokens: 600, completionTokens: 500 });
    expect(result.estimatedCostUsd).not.toBeNull();
    expect(seen[0]?.kind).toBe('action_plan');
    expect(seen[0]?.user).toContain('Kadıköyde küçük bir kafe');
    expect(seen[0]?.user).toContain('Pazar araştırması: orta yoğunluk.');
    expect(seen[0]?.user).toContain('Danışma kurulu: finans varsayımları');
    expect(seen[0]?.actionPlan?.currencyCode).toBe('TRY');
  });

  it('repairs once and sums token usage', async () => {
    const seen: StructuredPromptInput[] = [];
    const invalid = makePlan();
    invalid.validationTasks = invalid.validationTasks.slice(0, 6);
    const provider = createStructuredProvider([invalid, makePlan()], seen);

    const result = await runActionPlanMvp(baseInput, provider);

    expect(result.usage).toEqual({ promptTokens: 1200, completionTokens: 1000 });
    expect(seen).toHaveLength(2);
    expect(seen[1]?.user).toContain('Previous response failed validation');
  });

  it('fails terminally after an invalid repair attempt', async () => {
    const invalid = makePlan();
    invalid.validationTasks = invalid.validationTasks.slice(0, 5);
    const provider = createStructuredProvider([invalid]);
    await expect(runActionPlanMvp(baseInput, provider)).rejects.toBeInstanceOf(
      AiGatewayError,
    );
  });
});

describe('createStubProvider action plan', () => {
  it('returns a valid Turkish plan with seven ordered days', async () => {
    const provider = createStubProvider();
    const result = await runActionPlanMvp(baseInput, provider);

    expect(() => ActionPlanSchema.parse(result.plan)).not.toThrow();
    expect(result.plan.validationTasks.map((task) => task.day)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(result.plan.milestones).toHaveLength(3);
    expect(result.plan.currency).toBe('TRY');
    expect(result.plan.summary).toContain('7 günlük doğrulama');
  });

  it('localizes English with USD budget items', async () => {
    const provider = createStubProvider();
    const result = await runActionPlanMvp(
      { ...baseInput, locale: 'en', currencyCode: 'USD' },
      provider,
    );

    expect(result.plan.currency).toBe('USD');
    expect(result.plan.summary).toContain('Seven-day validation');
    expect(result.plan.budgetItems[0]?.amount).toBe(10_000);
    expect(result.plan.validationTasks[0]?.title).toContain('interviews');
  });
});
