import { z } from 'zod';

export const MARKET_RESEARCH_DENSITIES = ['low', 'medium', 'saturated'] as const;
export type MarketResearchDensity = (typeof MARKET_RESEARCH_DENSITIES)[number];

export const MarketResearchCompetitorSchema = z.object({
  name: z.string().trim().min(1).max(200),
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().min(0).nullable(),
  priceLevel: z.string().trim().max(40).nullable(),
  note: z.string().trim().max(400),
});

export const MarketResearchCitationSchema = z.object({
  title: z.string().trim().min(1).max(300),
  url: z.string().trim().url().max(1_000),
});

export const MarketResearchReportSchema = z
  .object({
    executiveVerdict: z.object({
      summary: z.string().trim().min(1).max(1_500),
      competitionScore: z.number().int().min(1).max(10),
    }),
    localCompetitionSummary: z.object({
      density: z.enum(MARKET_RESEARCH_DENSITIES),
      competitors: z.array(MarketResearchCompetitorSchema).max(8),
      opportunityGaps: z.array(z.string().trim().min(1).max(400)).length(3),
      demandTrends: z.array(z.string().trim().min(1).max(400)).min(1).max(5),
    }),
    estimatedCapitalBreakdown: z.object({
      minAmount: z.number().min(0),
      maxAmount: z.number().min(0),
      currency: z.string().trim().length(3),
      items: z
        .array(
          z.object({
            category: z.string().trim().min(1).max(120),
            range: z.string().trim().min(1).max(160),
            note: z.string().trim().max(300),
          }),
        )
        .min(1)
        .max(10),
    }),
    regulatoryAndOperationalNotes: z
      .array(z.string().trim().min(1).max(500))
      .min(1)
      .max(8),
    citations: z.array(MarketResearchCitationSchema).min(1).max(10),
  })
  .superRefine((value, ctx) => {
    if (
      value.estimatedCapitalBreakdown.minAmount >
      value.estimatedCapitalBreakdown.maxAmount
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['estimatedCapitalBreakdown', 'minAmount'],
        message: 'minAmount must be less than or equal to maxAmount.',
      });
    }
  });

export type MarketResearchCompetitor = z.infer<typeof MarketResearchCompetitorSchema>;
export type MarketResearchReport = z.infer<typeof MarketResearchReportSchema>;

export interface MarketWebEvidence {
  title: string;
  url: string;
  content: string;
}

export interface MarketPlaceReviewEvidence {
  text: string;
  rating: number | null;
}

export interface MarketPlaceEvidence {
  name: string;
  address: string | null;
  rating: number | null;
  reviewCount: number | null;
  priceLevel: string | null;
  primaryType: string | null;
  reviews: MarketPlaceReviewEvidence[];
}
