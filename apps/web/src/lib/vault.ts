import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  isValidVaultPin,
  sanitizeVaultNextPath,
  validateVaultPinSetup,
  VAULT_PIN_PATTERN,
  type VaultPinSetupError,
} from './vault-shared';

export {
  isValidVaultPin,
  sanitizeVaultNextPath,
  validateVaultPinSetup,
  VAULT_PIN_PATTERN,
  type VaultPinSetupError,
};

export const VAULT_UNLOCK_COOKIE = 'mindloom_vault_unlock';
export const VAULT_UNLOCK_TTL_SECONDS = 15 * 60;

export function getVaultUnlockSecret(
  env: Record<string, string | undefined> = process.env,
): string {
  return (
    env.VAULT_UNLOCK_SECRET?.trim() ||
    env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ''
  );
}

export function createVaultUnlockToken(params: {
  userId: string;
  expiresAtMs: number;
  secret: string;
}): string | null {
  if (!params.userId || !params.secret || !Number.isFinite(params.expiresAtMs)) {
    return null;
  }

  const payload = `${params.userId}.${params.expiresAtMs}`;
  const signature = createHmac('sha256', params.secret).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

export function verifyVaultUnlockToken(
  token: string | null | undefined,
  params: { userId: string; secret: string; nowMs?: number },
): boolean {
  if (!token || !params.userId || !params.secret) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return false;
  }

  const [tokenUserId, expiresRaw, signature] = parts;
  if (tokenUserId !== params.userId || !/^[0-9]+$/.test(expiresRaw)) {
    return false;
  }

  const expiresAtMs = Number(expiresRaw);
  const nowMs = params.nowMs ?? Date.now();
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
    return false;
  }

  const expectedSignature = createHmac('sha256', params.secret)
    .update(`${tokenUserId}.${expiresRaw}`)
    .digest('hex');

  const provided = Buffer.from(signature, 'utf8');
  const expected = Buffer.from(expectedSignature, 'utf8');
  if (provided.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(provided, expected);
}

export function isVaultUnlockedCookie(
  token: string | null | undefined,
  userId: string,
  options: { env?: Record<string, string | undefined>; nowMs?: number } = {},
): boolean {
  const secret = getVaultUnlockSecret(options.env);
  return verifyVaultUnlockToken(token, {
    userId,
    secret,
    nowMs: options.nowMs,
  });
}
