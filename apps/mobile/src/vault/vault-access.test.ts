import { describe, expect, it } from 'vitest';
import {
  VAULT_UNLOCK_TTL_MS,
  isVaultUnlocked,
  isValidVaultPin,
  lockVault,
  markVaultUnlocked,
  validateVaultPinSetup,
} from './vault-access';

describe('mobile vault PIN validation', () => {
  it('accepts 4-6 digit PINs only', () => {
    expect(isValidVaultPin('1234')).toBe(true);
    expect(isValidVaultPin('123456')).toBe(true);
    expect(isValidVaultPin('123')).toBe(false);
    expect(isValidVaultPin('12ab')).toBe(false);
  });

  it('requires matching confirmation', () => {
    expect(validateVaultPinSetup('1234', '1234')).toEqual({ ok: true });
    expect(validateVaultPinSetup('12', '12')).toEqual({
      ok: false,
      code: 'INVALID_FORMAT',
    });
    expect(validateVaultPinSetup('1234', '0000')).toEqual({
      ok: false,
      code: 'MISMATCH',
    });
  });
});

describe('mobile vault unlock state', () => {
  it('unlocks for the matching user until expiry', () => {
    lockVault();
    markVaultUnlocked('user-1', 1_000);
    expect(isVaultUnlocked('user-1', 1_000)).toBe(true);
    expect(isVaultUnlocked('user-2', 1_000)).toBe(false);
    expect(isVaultUnlocked('user-1', 1_000 + VAULT_UNLOCK_TTL_MS)).toBe(false);
  });

  it('locks explicitly and clears expired state', () => {
    lockVault();
    markVaultUnlocked('user-1', 5_000, 1_000);
    expect(isVaultUnlocked('user-1', 5_500)).toBe(true);
    lockVault();
    expect(isVaultUnlocked('user-1', 5_500)).toBe(false);

    markVaultUnlocked('user-1', 1_000, 500);
    expect(isVaultUnlocked('user-1', 2_000)).toBe(false);
    expect(isVaultUnlocked('user-1', 1_100)).toBe(false);
  });
});
