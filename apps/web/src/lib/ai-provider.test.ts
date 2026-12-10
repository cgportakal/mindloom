import { describe, expect, it } from 'vitest';
import { resolveEnrichmentProvider } from './ai-provider';

describe('resolveEnrichmentProvider', () => {
  it('defaults to the deterministic stub provider', () => {
    const provider = resolveEnrichmentProvider({});
    expect(provider.id).toBe('stub');
    expect(provider.model).toBe('stub-deterministic');
  });

  it('falls back to stub for unknown provider values', () => {
    expect(resolveEnrichmentProvider({ AI_PROVIDER: 'something-else' }).id).toBe('stub');
  });

  it('requires a key for OpenRouter', () => {
    expect(() => resolveEnrichmentProvider({ AI_PROVIDER: 'openrouter' })).toThrow(
      'AI_PROVIDER_NOT_CONFIGURED',
    );
  });

  it('creates OpenRouter with a model override', () => {
    const provider = resolveEnrichmentProvider({
      AI_PROVIDER: 'openrouter',
      OPENROUTER_API_KEY: 'test-key',
      AI_MODEL: 'openai/gpt-4o-mini',
    });

    expect(provider.id).toBe('openrouter');
    expect(provider.model).toBe('openai/gpt-4o-mini');
    expect(provider.billingSource).toBe('platform_credit');
  });
});
