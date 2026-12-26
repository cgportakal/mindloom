import { StubMediaProvider, createGoogleMediaProvider } from '@mindloom/ai';
import type { MediaProvider } from '@mindloom/ai';

export interface MediaEnv {
  MEDIA_PROVIDER?: string;
  MEDIA_MODEL?: string;
  GOOGLE_AI_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  NODE_ENV?: string;
}

/**
 * STT/OCR sağlayıcı seçimi. Varsayılan `stub` anahtar gerektirmez; gerçek
 * kullanım için `MEDIA_PROVIDER=google` + `GOOGLE_AI_API_KEY`.
 */
export function resolveMediaProvider(
  env: MediaEnv = {
    MEDIA_PROVIDER: process.env.MEDIA_PROVIDER,
    MEDIA_MODEL: process.env.MEDIA_MODEL,
    GOOGLE_AI_API_KEY: process.env.GOOGLE_AI_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
  },
): MediaProvider {
  const requested = (env.MEDIA_PROVIDER ?? 'stub').trim().toLowerCase();
  const isProduction = (env.NODE_ENV ?? process.env.NODE_ENV) === 'production';

  if (requested === '' || requested === 'stub') {
    if (isProduction) {
      throw new Error('MEDIA_PROVIDER_NOT_CONFIGURED');
    }
    return new StubMediaProvider();
  }

  if (requested === 'google' || requested === 'gemini') {
    const apiKey = env.GOOGLE_AI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('MEDIA_PROVIDER_NOT_CONFIGURED');
    }

    return createGoogleMediaProvider({
      apiKey,
      model: env.MEDIA_MODEL?.trim() || undefined,
    });
  }

  throw new Error(`MEDIA_PROVIDER_UNSUPPORTED: ${requested}`);
}
