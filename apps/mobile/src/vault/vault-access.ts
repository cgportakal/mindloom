export const VAULT_PIN_PATTERN = /^[0-9]{4,6}$/;
export const VAULT_UNLOCK_TTL_MS = 15 * 60 * 1000;

export type VaultPinSetupError = 'INVALID_FORMAT' | 'MISMATCH';

let unlockedState: { userId: string; expiresAtMs: number } | null = null;

export function isValidVaultPin(pin: string): boolean {
  return VAULT_PIN_PATTERN.test(pin);
}

export function validateVaultPinSetup(
  pin: string,
  confirmPin: string,
): { ok: true } | { ok: false; code: VaultPinSetupError } {
  if (!isValidVaultPin(pin)) {
    return { ok: false, code: 'INVALID_FORMAT' };
  }
  if (pin !== confirmPin) {
    return { ok: false, code: 'MISMATCH' };
  }
  return { ok: true };
}

export function markVaultUnlocked(
  userId: string,
  nowMs: number = Date.now(),
  ttlMs: number = VAULT_UNLOCK_TTL_MS,
): void {
  unlockedState = { userId, expiresAtMs: nowMs + ttlMs };
}

export function isVaultUnlocked(
  userId: string,
  nowMs: number = Date.now(),
): boolean {
  if (!unlockedState || unlockedState.userId !== userId) {
    return false;
  }
  if (unlockedState.expiresAtMs <= nowMs) {
    unlockedState = null;
    return false;
  }
  return true;
}

export function lockVault(): void {
  unlockedState = null;
}
