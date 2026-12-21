import { describe, expect, it } from 'vitest';
import { byokProviderFor, maskApiKey, validateByokInput } from './ai-credentials';

describe('byokProviderFor', () => {
  it('maps runtime provider names', () => {
    expect(byokProviderFor('google')).toBe('gemini');
    expect(byokProviderFor('gemini')).toBe('gemini');
    expect(byokProviderFor('openai')).toBe('openai');
    expect(byokProviderFor('openrouter')).toBe('openrouter');
    expect(byokProviderFor('stub')).toBeNull();
    expect(byokProviderFor(undefined)).toBeNull();
  });
});

describe('validateByokInput', () => {
  const key = 'sk-test-1234567890abcdef';

  it('accepts a valid payload and defaults the label', () => {
    expect(
      validateByokInput({ provider: 'gemini', apiKey: `  ${key}  `, label: '', model: '' }),
    ).toEqual({
      ok: true,
      provider: 'gemini',
      apiKey: key,
      label: 'gemini',
      model: null,
    });
  });

  it('keeps an optional model and label', () => {
    expect(
      validateByokInput({
        provider: 'openai',
        apiKey: key,
        label: 'Kisisel anahtar',
        model: 'text-embedding-3-small',
      }),
    ).toMatchObject({
      ok: true,
      label: 'Kisisel anahtar',
      model: 'text-embedding-3-small',
    });
  });

  it('rejects unknown providers, short keys and oversized fields', () => {
    expect(validateByokInput({ provider: 'deepgram', apiKey: key })).toEqual({
      ok: false,
      code: 'INVALID_PROVIDER',
    });
    expect(validateByokInput({ provider: 'gemini', apiKey: 'short' })).toEqual({
      ok: false,
      code: 'INVALID_KEY',
    });
    expect(validateByokInput({ provider: 'gemini', apiKey: key, model: 'x'.repeat(101) })).toEqual({
      ok: false,
      code: 'INVALID_MODEL',
    });
    expect(validateByokInput({ provider: 'gemini', apiKey: key, model: '../secret' })).toEqual({
      ok: false,
      code: 'INVALID_MODEL',
    });
    expect(validateByokInput({ provider: 'gemini', apiKey: key, label: 'x'.repeat(61) })).toEqual({
      ok: false,
      code: 'INVALID_LABEL',
    });
  });
});

describe('maskApiKey', () => {
  it('shows only the last four characters', () => {
    expect(maskApiKey('sk-very-secret-9f2a')).toBe('****9f2a');
    expect(maskApiKey('abc')).toBe('****');
  });
});
