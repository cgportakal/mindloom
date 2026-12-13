import { createHmac, randomBytes } from 'node:crypto';

/** Karıştırılabilecek karakterler (0/O, 1/I/L) hariç tutulur. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LINK_CODE_LENGTH = 8;
export const LINK_CODE_TTL_MINUTES = 15;

export function generateLinkCode(
  length: number = LINK_CODE_LENGTH,
  bytes: () => Buffer = () => randomBytes(length * 2),
): string {
  const random = bytes();
  let code = '';

  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[random[index] % CODE_ALPHABET.length];
  }

  return code;
}

/** Kullanıcı kodları büyük/küçük harf ve boşluk farkından etkilenmez. */
export function normalizeLinkCode(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

/** Kod veritabanında düz metin tutulmaz; HMAC-SHA256 ile saklanır. */
export function hashLinkCode(secret: string, code: string): string {
  return createHmac('sha256', secret).update(normalizeLinkCode(code)).digest('hex');
}

export function linkCodeExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + LINK_CODE_TTL_MINUTES * 60_000);
}
