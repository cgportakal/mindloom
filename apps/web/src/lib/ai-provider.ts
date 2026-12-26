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
  NODE_ENV?: string;
}

export function resolveEnrichmentProvider(
  env: EnrichmentEnv = {
    AI_PROVIDER: process.env.AI_PROVIDER,
    AI_MODEL: process.env.AI_MODEL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
  },
): EnrichmentProvider {
  const provider = (env.AI_PROVIDER ?? 'stub').trim().toLowerCase();
  const isProduction = (env.NODE_ENV ?? process.env.NODE_ENV) === 'production';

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

  if (isProduction) {
    throw new Error('AI_PROVIDER_NOT_CONFIGURED');
  }

  return createStubProvider();
}
