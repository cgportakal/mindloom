import { describe, expect, it } from 'vitest';
import {
  extractBearerToken,
  isLocaleValue,
  mobileAiErrorStatus,
} from './mobile-ai-http';

describe('extractBearerToken', () => {
  it('extracts case-insensitive Bearer tokens', () => {
    expect(extractBearerToken('Bearer token-123')).toBe('token-123');
    expect(extractBearerToken('bearer   token-456  ')).toBe('token-456');
  });

  it('rejects missing or malformed authorization headers', () => {
    expect(extractBearerToken(null)).toBeNull();
    expect(extractBearerToken('Basic abc')).toBeNull();
    expect(extractBearerToken('Bearer ')).toBeNull();
  });
});

describe('mobileAiErrorStatus', () => {
  it('maps auth, privacy, quota and validation errors to HTTP statuses', () => {
    expect(mobileAiErrorStatus('UNAUTHENTICATED')).toBe(401);
    expect(mobileAiErrorStatus('AI_BLOCKED')).toBe(403);
    expect(mobileAiErrorStatus('NOT_FOUND')).toBe(404);
    expect(mobileAiErrorStatus('SESSION_COMPLETE')).toBe(409);
    expect(mobileAiErrorStatus('QUOTA_EXCEEDED')).toBe(429);
    expect(mobileAiErrorStatus('NO_NEW_ENTRIES')).toBe(409);
    expect(mobileAiErrorStatus('NO_CHANGES')).toBe(409);
    expect(mobileAiErrorStatus('VERSION_CONFLICT')).toBe(409);
    expect(mobileAiErrorStatus('LEDGER_FAILED')).toBe(500);
    expect(mobileAiErrorStatus('AI_PROVIDER_NOT_CONFIGURED')).toBe(503);
    expect(mobileAiErrorStatus('INVALID_REQUEST')).toBe(400);
    expect(mobileAiErrorStatus('INVALID_INPUT')).toBe(400);
    expect(mobileAiErrorStatus('ANSWER_TOO_LONG')).toBe(400);
    expect(mobileAiErrorStatus('NO_EVIDENCE')).toBe(422);
    expect(mobileAiErrorStatus('PIVOT_INVALID')).toBe(400);
    expect(mobileAiErrorStatus('CREATE_FAILED')).toBe(500);
    expect(mobileAiErrorStatus('TOOL_FAILED')).toBe(502);
    expect(mobileAiErrorStatus('TOOL_NOT_CONFIGURED')).toBe(503);
    expect(mobileAiErrorStatus('IMPORT_FAILED')).toBe(500);
    expect(mobileAiErrorStatus('UPDATE_FAILED')).toBe(500);
    expect(mobileAiErrorStatus('SAVE_FAILED')).toBe(500);
    expect(mobileAiErrorStatus('AI_FAILED')).toBe(502);
  });
});

describe('isLocaleValue', () => {
  it('accepts supported locales only', () => {
    expect(isLocaleValue('tr')).toBe(true);
    expect(isLocaleValue('en')).toBe(true);
    expect(isLocaleValue('de')).toBe(false);
    expect(isLocaleValue(null)).toBe(false);
  });
});
