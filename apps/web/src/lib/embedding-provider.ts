import {
  LocalEmbeddingProvider,
  createGoogleEmbeddingProvider,
  createOpenAiEmbeddingProvider,
  type EmbeddingProvider,
} from '@mindloom/ai';

export interface EmbeddingEnv {
  EMBEDDING_PROVIDER?: string;
  EMBEDDING_MODEL?: string;
  OPENAI_API_KEY?: string;
  GOOGLE_AI_API_KEY?: string;
}

/**
 * Embedding sağlayıcı seçimi. Varsayılan `local` anahtar gerektirmez; anlamsal
 * kalite için `EMBEDDING_PROVIDER=google` + `GOOGLE_AI_API_KEY` veya
 * `EMBEDDING_PROVIDER=openai` + `OPENAI_API_KEY`.
 */
export function resolveEmbeddingProvider(
  env: EmbeddingEnv = {
    EMBEDDING_PROVIDER: process.env.EMBEDDING_PROVIDER,
    EMBEDDING_MODEL: process.env.EMBEDDING_MODEL,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY,
  },
): EmbeddingProvider {
  const provider = (env.EMBEDDING_PROVIDER ?? 'local').trim().toLowerCase();

  if (provider === 'google' || provider === 'gemini') {
    const apiKey = env.GOOGLE_AI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('EMBEDDING_PROVIDER_NOT_CONFIGURED');
    }

    return createGoogleEmbeddingProvider({
      apiKey,
      model: env.EMBEDDING_MODEL?.trim() || undefined,
    });
  }

  if (provider === 'openai') {
    const apiKey = env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('EMBEDDING_PROVIDER_NOT_CONFIGURED');
    }

    return createOpenAiEmbeddingProvider({
      apiKey,
      model: env.EMBEDDING_MODEL?.trim() || undefined,
    });
  }

  return new LocalEmbeddingProvider();
}
