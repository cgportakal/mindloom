import { z } from 'zod';

export const CAPTURE_SOURCES = ['web_studio', 'mobile_quick'] as const;

export const CaptureRequestSchema = z.object({
  text: z.string().trim().min(1, 'capture.textRequired').max(20_000),
  clientMutationId: z.string().uuid(),
  locale: z.enum(['tr', 'en']),
  captureSource: z.enum(CAPTURE_SOURCES).default('web_studio'),
  capturedAt: z.string().datetime().optional(),
});

export type CaptureRequest = z.infer<typeof CaptureRequestSchema>;

export type CaptureSource = (typeof CAPTURE_SOURCES)[number];
