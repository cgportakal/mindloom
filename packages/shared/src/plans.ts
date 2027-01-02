export const PLAN_TIERS = ['free_byok', 'personal_pro', 'team_studio'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const PAID_PLAN_TIERS = ['personal_pro', 'team_studio'] as const;
export type PaidPlanTier = (typeof PAID_PLAN_TIERS)[number];

export const DEFAULT_PLAN_TIER: PlanTier = 'personal_pro';

export interface PlanDefinition {
  tier: PlanTier;
  priceMonthlyUsd: number;
  monthlyAiCreditUsd: number;
  dailyAiLimit: number;
  byokOnly: boolean;
}

export const PLAN_DEFINITIONS: Record<PlanTier, PlanDefinition> = {
  free_byok: {
    tier: 'free_byok',
    priceMonthlyUsd: 0,
    monthlyAiCreditUsd: 0,
    dailyAiLimit: 10,
    byokOnly: true,
  },
  personal_pro: {
    tier: 'personal_pro',
    priceMonthlyUsd: 19,
    monthlyAiCreditUsd: 15,
    dailyAiLimit: 50,
    byokOnly: false,
  },
  team_studio: {
    tier: 'team_studio',
    priceMonthlyUsd: 49,
    monthlyAiCreditUsd: 50,
    dailyAiLimit: 200,
    byokOnly: false,
  },
};

export function isPlanTier(value: unknown): value is PlanTier {
  return typeof value === 'string' && (PLAN_TIERS as readonly string[]).includes(value);
}

export function isPaidPlanTier(value: unknown): value is PaidPlanTier {
  return typeof value === 'string' && (PAID_PLAN_TIERS as readonly string[]).includes(value);
}

export function parsePlanTier(value: unknown, fallback: PlanTier = DEFAULT_PLAN_TIER): PlanTier {
  return isPlanTier(value) ? value : fallback;
}

export function getPlanDefinition(value: unknown): PlanDefinition {
  return PLAN_DEFINITIONS[parsePlanTier(value)];
}

export function planDailyAiLimit(value: unknown): number {
  return getPlanDefinition(value).dailyAiLimit;
}

export function planMonthlyAiCreditUsd(value: unknown): number {
  return getPlanDefinition(value).monthlyAiCreditUsd;
}
