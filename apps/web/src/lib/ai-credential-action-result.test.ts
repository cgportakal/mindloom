import { describe, expect, it } from 'vitest';
import { mapAiCredentialRpcError } from './ai-credentials';

describe('mapAiCredentialRpcError', () => {
  it('maps known RPC validation errors', () => {
    expect(mapAiCredentialRpcError('INVALID_PROVIDER')).toBe('INVALID_PROVIDER');
    expect(mapAiCredentialRpcError('invalid_key')).toBe('INVALID_KEY');
    expect(mapAiCredentialRpcError('INVALID_MODEL')).toBe('INVALID_MODEL');
    expect(mapAiCredentialRpcError('INVALID_LABEL')).toBe('INVALID_LABEL');
  });

  it('falls back to FAILED for unknown or missing errors', () => {
    expect(mapAiCredentialRpcError('boom')).toBe('FAILED');
    expect(mapAiCredentialRpcError(null)).toBe('FAILED');
  });
});
