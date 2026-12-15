import { cookies } from 'next/headers';
import {
  createVaultUnlockToken,
  getVaultUnlockSecret,
  isVaultUnlockedCookie,
  VAULT_UNLOCK_COOKIE,
  VAULT_UNLOCK_TTL_SECONDS,
} from './vault';

function cookieSecure(): boolean {
  return process.env.NODE_ENV === 'production';
}

export async function isVaultUnlocked(userId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VAULT_UNLOCK_COOKIE)?.value;
  return isVaultUnlockedCookie(token, userId, { env: process.env });
}

export async function setVaultUnlockedCookie(userId: string): Promise<boolean> {
  const secret = getVaultUnlockSecret(process.env);
  if (!secret) {
    return false;
  }

  const token = createVaultUnlockToken({
    userId,
    expiresAtMs: Date.now() + VAULT_UNLOCK_TTL_SECONDS * 1000,
    secret,
  });
  if (!token) {
    return false;
  }

  const cookieStore = await cookies();
  cookieStore.set(VAULT_UNLOCK_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: VAULT_UNLOCK_TTL_SECONDS,
  });
  return true;
}

export async function clearVaultUnlockedCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(VAULT_UNLOCK_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    path: '/',
    maxAge: 0,
  });
}
