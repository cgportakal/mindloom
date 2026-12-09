import { describe, expect, it } from 'vitest';
import { CAPTURE_SOURCES, CaptureRequestSchema } from './capture';

const CLIENT_MUTATION_ID = '3f5c2a1e-9b7d-4c8e-8f2a-1b3c5d7e9f01';

function validCapture(overrides: Record<string, unknown> = {}) {
  return {
    text: 'Yeni fikir',
    clientMutationId: CLIENT_MUTATION_ID,
    locale: 'tr',
    ...overrides,
  };
}

describe('CaptureRequestSchema', () => {
  it('defaults the capture source to the web studio', () => {
    const parsed = CaptureRequestSchema.parse(validCapture());

    expect(parsed.captureSource).toBe('web_studio');
    expect(parsed.text).toBe('Yeni fikir');
  });

  it('trims surrounding whitespace', () => {
    const parsed = CaptureRequestSchema.parse(validCapture({ text: '  fikir  ' }));

    expect(parsed.text).toBe('fikir');
  });

  it('rejects empty and whitespace-only text', () => {
    expect(CaptureRequestSchema.safeParse(validCapture({ text: '' })).success).toBe(false);
    expect(CaptureRequestSchema.safeParse(validCapture({ text: '   ' })).success).toBe(false);
  });

  it('accepts the maximum length and rejects one character more', () => {
    expect(CaptureRequestSchema.safeParse(validCapture({ text: 'a'.repeat(20_000) })).success).toBe(
      true,
    );
    expect(CaptureRequestSchema.safeParse(validCapture({ text: 'a'.repeat(20_001) })).success).toBe(
      false,
    );
  });

  it('rejects malformed mutation identifiers', () => {
    expect(
      CaptureRequestSchema.safeParse(validCapture({ clientMutationId: 'not-a-uuid' })).success,
    ).toBe(false);
    expect(
      CaptureRequestSchema.safeParse(validCapture({ clientMutationId: undefined })).success,
    ).toBe(false);
  });

  it('rejects unsupported locales', () => {
    expect(CaptureRequestSchema.safeParse(validCapture({ locale: 'de' })).success).toBe(false);
    expect(CaptureRequestSchema.safeParse(validCapture({ locale: 'TR' })).success).toBe(false);
  });

  it('accepts every known capture source', () => {
    for (const source of CAPTURE_SOURCES) {
      const parsed = CaptureRequestSchema.parse(validCapture({ captureSource: source }));
      expect(parsed.captureSource).toBe(source);
    }
  });

  it('rejects unknown capture sources', () => {
    expect(
      CaptureRequestSchema.safeParse(validCapture({ captureSource: 'telegram_bot' })).success,
    ).toBe(false);
  });

  it('accepts an ISO timestamp and rejects a date-only value', () => {
    expect(
      CaptureRequestSchema.safeParse(
        validCapture({ capturedAt: '2026-12-09T10:15:00.000Z' }),
      ).success,
    ).toBe(true);
    expect(
      CaptureRequestSchema.safeParse(validCapture({ capturedAt: '2026-12-09' })).success,
    ).toBe(false);
  });

  it('strips unknown fields', () => {
    const parsed = CaptureRequestSchema.parse(validCapture({ injected: 'value' }));

    expect(parsed).not.toHaveProperty('injected');
  });
});
