import { describe, expect, it } from 'vitest';
import { assertAiAllowed } from './index';

describe('assertAiAllowed', () => {
  it('allows processing when the node opted in and is not in the vault', () => {
    expect(() =>
      assertAiAllowed({ allowAiProcessing: true, isVault: false }),
    ).not.toThrow();
  });

  it('blocks processing when the node opted out', () => {
    expect(() =>
      assertAiAllowed({ allowAiProcessing: false, isVault: false }),
    ).toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });

  it('blocks vault nodes even when AI processing is allowed', () => {
    expect(() =>
      assertAiAllowed({ allowAiProcessing: true, isVault: true }),
    ).toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });

  it('blocks vault nodes that also opted out', () => {
    expect(() =>
      assertAiAllowed({ allowAiProcessing: false, isVault: true }),
    ).toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });
});
