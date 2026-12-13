import {
  createGoogleEnrichmentProvider,
  createOpenRouterProvider,
  createStubProvider,
  type EnrichmentProvider,
} from '@mindloom/ai';

export interface EnrichmentEnv {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  OPENROUTER_API_KEY?: string;
  GOOGLE_AI_API_KEY?: string;
}

export function resolveEnrichmentProvider(
  env: EnrichmentEnv = {
    AI_PROVIDER: process.env.AI_PROVIDER,
    AI_MODEL: process.env.AI_MODEL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY,
  },
): EnrichmentProvider {
  const provider = (env.AI_PROVIDER ?? 'stub').trim().toLowerCase();

  if (provider === 'google' || provider === 'gemini') {
    const apiKey = env.GOOGLE_AI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('AI_PROVIDER_NOT_CONFIGURED');
    }

    return createGoogleEnrichmentProvider({
      apiKey,
      model: env.AI_MODEL?.trim() || undefined,
    });
  }

  if (provider === 'openrouter') {
    const apiKey = env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('AI_PROVIDER_NOT_CONFIGURED');
    }

    return createOpenRouterProvider({
      apiKey,
      model: env.AI_MODEL?.trim() || undefined,
      billingSource: 'platform_credit',
    });
  }

  return createStubProvider();
}
