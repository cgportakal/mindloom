import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAN_TIER,
  PLAN_DEFINITIONS,
  PLAN_TIERS,
  getPlanDefinition,
  isPaidPlanTier,
  isPlanTier,
  parsePlanTier,
  planDailyAiLimit,
  planMonthlyAiCreditUsd,
} from './plans';

describe('plan catalog', () => {
  it('defines all three tiers with consistent limits', () => {
    expect(PLAN_TIERS).toEqual(['free_byok', 'personal_pro', 'team_studio']);
    expect(DEFAULT_PLAN_TIER).toBe('personal_pro');
    expect(planMonthlyAiCreditUsd('personal_pro')).toBe(15);
    expect(planDailyAiLimit('free_byok')).toBeLessThan(planDailyAiLimit('personal_pro'));
    expect(planDailyAiLimit('personal_pro')).toBeLessThan(planDailyAiLimit('team_studio'));
    expect(getPlanDefinition('team_studio')).toEqual(PLAN_DEFINITIONS.team_studio);
  });

  it('validates and falls back safely for unknown tiers', () => {
    expect(isPlanTier('team_studio')).toBe(true);
    expect(isPlanTier('enterprise')).toBe(false);
    expect(parsePlanTier('unknown')).toBe('personal_pro');
    expect(parsePlanTier(null, 'free_byok')).toBe('free_byok');
    expect(isPaidPlanTier('personal_pro')).toBe(true);
    expect(isPaidPlanTier('free_byok')).toBe(false);
  });
});
