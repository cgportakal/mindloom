import { z } from 'zod';

export const DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH = 50_000;
export const DOCUMENT_SYNTHESIS_MAX_SUMMARY_LENGTH = 500;

export const DocumentSynthesisSchema = z.object({
  synthesizedContent: z
    .string()
    .trim()
    .min(1)
    .max(DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH),
  changeSummary: z
    .string()
    .trim()
    .min(1)
    .max(DOCUMENT_SYNTHESIS_MAX_SUMMARY_LENGTH),
});

export type DocumentSynthesis = z.infer<typeof DocumentSynthesisSchema>;
