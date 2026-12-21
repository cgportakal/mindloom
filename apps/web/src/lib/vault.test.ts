import { describe, expect, it } from 'vitest';
import {
  createVaultUnlockToken,
  getVaultUnlockSecret,
  isVaultUnlockedCookie,
  isValidVaultPin,
  sanitizeVaultNextPath,
  validateVaultPinSetup,
  verifyVaultUnlockToken,
  VAULT_UNLOCK_TTL_SECONDS,
} from './vault';

describe('vault PIN validation', () => {
  it('accepts 4-6 digit PINs and rejects other values', () => {
    expect(isValidVaultPin('1234')).toBe(true);
    expect(isValidVaultPin('123456')).toBe(true);
    expect(isValidVaultPin('123')).toBe(false);
    expect(isValidVaultPin('1234567')).toBe(false);
    expect(isValidVaultPin('12a4')).toBe(false);
    expect(isValidVaultPin('')).toBe(false);
  });

  it('validates setup confirmation', () => {
    expect(validateVaultPinSetup('1234', '1234')).toEqual({ ok: true });
    expect(validateVaultPinSetup('12', '12')).toEqual({ ok: false, code: 'PIN_FORMAT' });
    expect(validateVaultPinSetup('1234', '5678')).toEqual({
      ok: false,
      code: 'PIN_MISMATCH',
    });
  });
});

describe('vault unlock token', () => {
  const userId = 'user-1';
  const secret = 'vault-test-secret';

  it('creates and verifies a signed token before expiry', () => {
    const token = createVaultUnlockToken({
      userId,
      expiresAtMs: 1_000_000,
      secret,
    });
    expect(token).toBeTruthy();
    expect(
      verifyVaultUnlockToken(token, { userId, secret, nowMs: 999_999 }),
    ).toBe(true);
  });

  it('rejects expired, tampered, malformed and cross-user tokens', () => {
    const token = createVaultUnlockToken({
      userId,
      expiresAtMs: 1_000_000,
      secret,
    });
    expect(token).toBeTruthy();
    expect(
      verifyVaultUnlockToken(token, { userId, secret, nowMs: 1_000_000 }),
    ).toBe(false);
    expect(
      verifyVaultUnlockToken(`${token}x`, { userId, secret, nowMs: 999_999 }),
    ).toBe(false);
    expect(
      verifyVaultUnlockToken(token, { userId: 'user-2', secret, nowMs: 999_999 }),
    ).toBe(false);
    expect(
      verifyVaultUnlockToken(token, { userId, secret: 'other-secret', nowMs: 999_999 }),
    ).toBe(false);
    expect(
      verifyVaultUnlockToken('not-a-token', { userId, secret, nowMs: 999_999 }),
    ).toBe(false);
    expect(
      verifyVaultUnlockToken(null, { userId, secret, nowMs: 999_999 }),
    ).toBe(false);
  });

  it('requires an explicit VAULT_UNLOCK_SECRET without service-role fallback', () => {
    expect(getVaultUnlockSecret({ VAULT_UNLOCK_SECRET: ' a ', SUPABASE_SERVICE_ROLE_KEY: 'b' })).toBe('a');
    expect(getVaultUnlockSecret({ SUPABASE_SERVICE_ROLE_KEY: ' b ' })).toBe('');
    expect(getVaultUnlockSecret({})).toBe('');
  });

  it('checks the cookie value against env and time', () => {
    const env = { VAULT_UNLOCK_SECRET: secret };
    const nowMs = 500_000;
    const token = createVaultUnlockToken({
      userId,
      expiresAtMs: nowMs + VAULT_UNLOCK_TTL_SECONDS * 1000,
      secret,
    });
    expect(isVaultUnlockedCookie(token, userId, { env, nowMs })).toBe(true);
    expect(isVaultUnlockedCookie(token, userId, { env: {}, nowMs })).toBe(false);
    expect(
      isVaultUnlockedCookie(token, userId, {
        env: { SUPABASE_SERVICE_ROLE_KEY: secret },
        nowMs,
      }),
    ).toBe(false);
    expect(
      isVaultUnlockedCookie(token, userId, {
        env,
        nowMs: nowMs + VAULT_UNLOCK_TTL_SECONDS * 1000,
      }),
    ).toBe(false);
  });
});

describe('sanitizeVaultNextPath', () => {
  it('keeps same-origin paths and rejects external or malformed values', () => {
    expect(sanitizeVaultNextPath('/api/export')).toBe('/api/export');
    expect(sanitizeVaultNextPath('/ideas/abc')).toBe('/ideas/abc');
    expect(sanitizeVaultNextPath('//evil.example')).toBeNull();
    expect(sanitizeVaultNextPath('https://evil.example')).toBeNull();
    expect(sanitizeVaultNextPath('/\\evil')).toBeNull();
    expect(sanitizeVaultNextPath('')).toBeNull();
    expect(sanitizeVaultNextPath(undefined)).toBeNull();
  });
});
