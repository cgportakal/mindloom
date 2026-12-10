import { describe, expect, it } from 'vitest';
import { estimateCostUsd } from './cost';

describe('estimateCostUsd', () => {
  it('computes cost from per-million prices', () => {
    expect(
      estimateCostUsd('google/gemini-2.5-flash', {
        promptTokens: 1_000_000,
        completionTokens: 1_000_000,
      }),
    ).toBe(2.8);
  });

  it('computes small notes in the expected range', () => {
    const cost = estimateCostUsd('google/gemini-2.5-flash', {
      promptTokens: 500,
      completionTokens: 200,
    });
    expect(cost).not.toBeNull();
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.002);
  });

  it('returns null for unknown models', () => {
    expect(estimateCostUsd('unknown/model', { promptTokens: 100, completionTokens: 100 })).toBeNull();
  });

  it('treats invalid token counts as zero', () => {
    expect(
      estimateCostUsd('openai/gpt-4o-mini', {
        promptTokens: Number.NaN,
        completionTokens: -10,
      }),
    ).toBe(0);
  });
});
