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
  let parsed = Layer1EnrichmentSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    // Tek seferlik onarım denemesi: model yapılandırılmış şemayı tutturamadıysa
    // hataları kısa bir ipucuyla geri gönder. Yine geçersizse terminal hata.
    const repairHint = parsed.error.issues
      .slice(0, 12)
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ')
      .slice(0, 500);

    const repaired = await provider.complete({ ...input, text, repairHint });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = Layer1EnrichmentSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    enrichment: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}
