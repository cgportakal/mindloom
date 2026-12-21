export const BYOK_PROVIDERS = ['gemini', 'openai', 'openrouter'] as const;

export type ByokProvider = (typeof BYOK_PROVIDERS)[number];

export const MIN_API_KEY_LENGTH = 16;
export const MAX_API_KEY_LENGTH = 512;
export const MAX_MODEL_LENGTH = 100;
export const MAX_LABEL_LENGTH = 60;
export const MODEL_NAME_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

export interface ByokFormInput {
  provider: unknown;
  apiKey: unknown;
  label?: unknown;
  model?: unknown;
}

export type ByokValidation =
  | {
      ok: true;
      provider: ByokProvider;
      apiKey: string;
      label: string;
      model: string | null;
    }
  | { ok: false; code: 'INVALID_PROVIDER' | 'INVALID_KEY' | 'INVALID_MODEL' | 'INVALID_LABEL' };

/** Çalışma zamanı sağlayıcı adını (google/gemini) BYOK anahtarına eşler. */
export function byokProviderFor(runtimeProvider: string | undefined): ByokProvider | null {
  const value = (runtimeProvider ?? '').trim().toLowerCase();

  if (value === 'google' || value === 'gemini') {
    return 'gemini';
  }
  if (value === 'openai') {
    return 'openai';
  }
  if (value === 'openrouter') {
    return 'openrouter';
  }

  return null;
}

export function validateByokInput(input: ByokFormInput): ByokValidation {
  const provider = typeof input.provider === 'string' ? input.provider.trim().toLowerCase() : '';
  if (!BYOK_PROVIDERS.includes(provider as ByokProvider)) {
    return { ok: false, code: 'INVALID_PROVIDER' };
  }

  const apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
  if (apiKey.length < MIN_API_KEY_LENGTH || apiKey.length > MAX_API_KEY_LENGTH) {
    return { ok: false, code: 'INVALID_KEY' };
  }

  const rawLabel = typeof input.label === 'string' ? input.label.trim() : '';
  if (rawLabel.length > MAX_LABEL_LENGTH) {
    return { ok: false, code: 'INVALID_LABEL' };
  }

  const rawModel = typeof input.model === 'string' ? input.model.trim() : '';
  if (rawModel.length > MAX_MODEL_LENGTH || (rawModel.length > 0 && !MODEL_NAME_PATTERN.test(rawModel))) {
    return { ok: false, code: 'INVALID_MODEL' };
  }

  return {
    ok: true,
    provider: provider as ByokProvider,
    apiKey,
    label: rawLabel || provider,
    model: rawModel || null,
  };
}

/** Arayüzde göstermek için son 4 karakter dışında her şeyi gizler. */
export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 4) {
    return '****';
  }

  return `****${trimmed.slice(-4)}`;
}

export type AiCredentialActionErrorCode =
  | 'INVALID_PROVIDER'
  | 'INVALID_KEY'
  | 'INVALID_MODEL'
  | 'INVALID_LABEL'
  | 'UNAUTHENTICATED'
  | 'FAILED';

export type AiCredentialActionResult =
  | { status: 'success' }
  | { status: 'error'; code: AiCredentialActionErrorCode };

export function mapAiCredentialRpcError(
  message: string | null | undefined,
): AiCredentialActionErrorCode {
  const normalized = (message ?? '').toUpperCase();
  if (normalized.includes('INVALID_PROVIDER')) return 'INVALID_PROVIDER';
  if (normalized.includes('INVALID_KEY')) return 'INVALID_KEY';
  if (normalized.includes('INVALID_MODEL')) return 'INVALID_MODEL';
  if (normalized.includes('INVALID_LABEL')) return 'INVALID_LABEL';
  return 'FAILED';
}
