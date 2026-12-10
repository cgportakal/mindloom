import { estimateCostUsd } from './cost';
import { Layer1EnrichmentSchema } from './enrichment-schema';
import { assertAiAllowed } from './privacy';
import type { EnrichmentInput, EnrichmentProvider, EnrichmentResult } from './provider-types';

export const MAX_AI_INPUT_LENGTH = 50_000;

export class AiGatewayError extends Error {
  readonly code: string;
  readonly issues: unknown;

  constructor(code: string, issues?: unknown) {
    super(code);
    this.name = 'AiGatewayError';
    this.code = code;
    this.issues = issues;
  }
}

export async function enrichCapture(
  input: EnrichmentInput,
  provider: EnrichmentProvider,
): Promise<EnrichmentResult> {
  assertAiAllowed(input.privacy);

  const text = input.text.trim();
  if (!text) {
    throw new AiGatewayError('AI_INPUT_EMPTY');
  }
  if (text.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const completion = await provider.complete({ ...input, text });
  const parsed = Layer1EnrichmentSchema.safeParse(completion.raw);

  if (!parsed.success) {
    throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
  }

  return {
    enrichment: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage: completion.usage,
    estimatedCostUsd: estimateCostUsd(provider.model, completion.usage),
    billingSource: provider.billingSource,
  };
}
