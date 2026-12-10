import { z } from 'zod';

export const NODE_TYPES = [
  'business_idea',
  'app_idea',
  'media_item',
  'person_note',
  'quick_thought',
] as const;

export const Layer1EnrichmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(1_000),
  nodeType: z.enum(NODE_TYPES),
  tags: z.array(z.string().trim().min(1).max(40)).max(8),
  questions: z.array(z.string().trim().min(1).max(500)).max(5),
});

export type Layer1Enrichment = z.infer<typeof Layer1EnrichmentSchema>;
export type NodeType = (typeof NODE_TYPES)[number];
