import { z } from 'zod';

export const ADVISORY_PERSONAS = [
  'finance',
  'marketing',
  'devil_advocate',
  'customer',
] as const;

export type AdvisoryPersona = (typeof ADVISORY_PERSONAS)[number];

const shortText = z.string().trim().min(1).max(400);
const boxText = z.string().trim().min(1).max(1_000);

export const AdvisoryPersonaReviewSchema = z.object({
  persona: z.enum(ADVISORY_PERSONAS),
  headline: z.string().trim().min(1).max(300),
  assessment: z.string().trim().min(1).max(1_200),
  keyQuestions: z.array(z.string().trim().min(1).max(300)).min(1).max(5),
  recommendations: z.array(z.string().trim().min(1).max(400)).min(1).max(5),
});

export const SwotSchema = z.object({
  strengths: z.array(shortText).min(1).max(6),
  weaknesses: z.array(shortText).min(1).max(6),
  opportunities: z.array(shortText).min(1).max(6),
  threats: z.array(shortText).min(1).max(6),
});

export const LeanCanvasSchema = z.object({
  problem: boxText,
  customerSegments: boxText,
  uniqueValueProposition: boxText,
  solution: boxText,
  channels: boxText,
  revenueStreams: boxText,
  costStructure: boxText,
  keyMetrics: boxText,
  unfairAdvantage: boxText,
});

export const RiskPivotSchema = z.object({
  risk: shortText,
  mitigation: shortText,
  pivot: shortText,
});

export const AdvisoryBoardReportSchema = z
  .object({
    executiveSummary: z.string().trim().min(1).max(1_500),
    personaReviews: z.array(AdvisoryPersonaReviewSchema).length(4),
    swot: SwotSchema,
    leanCanvas: LeanCanvasSchema,
    riskPivots: z.array(RiskPivotSchema).length(3),
  })
  .superRefine((value, ctx) => {
    const seen = new Set(value.personaReviews.map((review) => review.persona));
    if (
      seen.size !== ADVISORY_PERSONAS.length ||
      !ADVISORY_PERSONAS.every((persona) => seen.has(persona))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['personaReviews'],
        message: 'Persona reviews must include each advisory persona exactly once.',
      });
    }
  });

export type AdvisoryPersonaReview = z.infer<typeof AdvisoryPersonaReviewSchema>;
export type Swot = z.infer<typeof SwotSchema>;
export type LeanCanvas = z.infer<typeof LeanCanvasSchema>;
export type RiskPivot = z.infer<typeof RiskPivotSchema>;
export type AdvisoryBoardReport = z.infer<typeof AdvisoryBoardReportSchema>;
