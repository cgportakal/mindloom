import { describe, expect, it } from 'vitest';
import {
  LINK_CODE_LENGTH,
  generateLinkCode,
  hashLinkCode,
  linkCodeExpiry,
  normalizeLinkCode,
} from './channel-link';

describe('generateLinkCode', () => {
  it('uses only unambiguous characters and the requested length', () => {
    const code = generateLinkCode();
    expect(code).toHaveLength(LINK_CODE_LENGTH);
    expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]+$/);
  });

  it('is deterministic for injected bytes', () => {
    const bytes = () => Buffer.from(new Array(64).fill(0));
    expect(generateLinkCode(4, bytes)).toBe('AAAA');
  });
});

describe('normalizeLinkCode', () => {
  it('strips separators and uppercases', () => {
    expect(normalizeLinkCode(' ab-cd ef ')).toBe('ABCDEF');
  });
});

describe('hashLinkCode', () => {
  it('is stable and normalizes the input', () => {
    const first = hashLinkCode('secret', 'abcd-efgh');
    const second = hashLinkCode('secret', 'ABCD EFGH');
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('changes with the secret', () => {
    expect(hashLinkCode('a', 'CODE')).not.toBe(hashLinkCode('b', 'CODE'));
  });
});

describe('linkCodeExpiry', () => {
  it('adds the configured TTL', () => {
    const now = new Date('2026-12-13T18:00:00.000Z');
    expect(linkCodeExpiry(now).toISOString()).toBe('2026-12-13T18:15:00.000Z');
  });
});
