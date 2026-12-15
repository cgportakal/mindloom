export const VAULT_PIN_PATTERN = /^[0-9]{4,6}$/;

export type VaultPinSetupError = 'PIN_FORMAT' | 'PIN_MISMATCH';

export function isValidVaultPin(pin: string): boolean {
  return VAULT_PIN_PATTERN.test(pin);
}

export function validateVaultPinSetup(
  pin: string,
  confirmPin: string,
): { ok: true } | { ok: false; code: VaultPinSetupError } {
  if (!isValidVaultPin(pin)) {
    return { ok: false, code: 'PIN_FORMAT' };
  }
  if (pin !== confirmPin) {
    return { ok: false, code: 'PIN_MISMATCH' };
  }
  return { ok: true };
}

export function sanitizeVaultNextPath(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.length > 200
  ) {
    return null;
  }

  return trimmed;
}
